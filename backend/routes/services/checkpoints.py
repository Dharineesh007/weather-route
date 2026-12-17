
import math


EARTH_RADIUS_MILES = 3958.8
MILES_TO_METERS = 1609.344


def haversine_distance(coord1, coord2):
    lon1, lat1 = coord1
    lon2, lat2 = coord2

    lat1 = math.radians(lat1)
    lat2 = math.radians(lat2)

    dlat = lat2 - lat1
    dlon = math.radians(lon2 - lon1)

    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(lat1) * math.cos(lat2)
        * math.sin(dlon / 2) ** 2
    )

    return 2 * EARTH_RADIUS_MILES * math.asin(math.sqrt(a))


def interpolate_coordinate(coord1, coord2, fraction):
    lon = coord1[0] + (coord2[0] - coord1[0]) * fraction
    lat = coord1[1] + (coord2[1] - coord1[1]) * fraction

    return [lon, lat]


def find_coordinate(coordinates, target_distance):
    cumulative = [0.0]

    for i in range(1, len(coordinates)):
        distance = haversine_distance(
            coordinates[i - 1],
            coordinates[i]
        )

        cumulative.append(cumulative[-1] + distance)

    total = cumulative[-1]

    if total <= 0:
        return coordinates[0]

    target = min(target_distance, total)

    for i in range(1, len(cumulative)):
        if cumulative[i] >= target:
            segment = cumulative[i] - cumulative[i - 1]

            fraction = (
                (target - cumulative[i - 1]) / segment
                if segment > 0 else 0
            )

            return interpolate_coordinate(
                coordinates[i - 1],
                coordinates[i],
                fraction
            )

    return coordinates[-1]


def get_step_timing(route, target_miles):
    steps = [
        step
        for leg in route.get("legs", [])
        for step in leg.get("steps", [])
    ]

    if not steps:
        return None

    target_meters = target_miles * MILES_TO_METERS

    cumulative_distance = 0
    cumulative_duration = 0

    for step in steps:
        step_distance = step.get("distance", 0)
        step_duration = step.get("duration", 0)

        if cumulative_distance + step_distance >= target_meters:
            remaining = target_meters - cumulative_distance

            fraction = (
                remaining / step_distance
                if step_distance > 0 else 0
            )

            return (
                cumulative_duration + fraction * step_duration
            ) / 3600

        cumulative_distance += step_distance
        cumulative_duration += step_duration

    return cumulative_duration / 3600


def generate_checkpoints(route, interval_miles=25):

    if interval_miles not in (10, 25, 50):
        raise ValueError(
            "Checkpoint interval must be 10, 25, or 50 miles."
        )

    coordinates = route.get("coordinates")
    route_distance = route.get("distance_miles")
    travel_time = route.get("travel_time_hours")

    if not coordinates or len(coordinates) < 2:
        raise ValueError("Invalid route geometry.")

    if route_distance is None or route_distance <= 0:
        raise ValueError("Invalid route distance.")

    if travel_time is None or travel_time <= 0:
        raise ValueError("Invalid route travel time.")

    geometry_distances = [0.0]

    for i in range(1, len(coordinates)):
        geometry_distances.append(
            geometry_distances[-1] +
            haversine_distance(
                coordinates[i - 1],
                coordinates[i]
            )
        )

    geometry_distance = geometry_distances[-1]

    if geometry_distance <= 0:
        raise ValueError(
            "Route geometry has no measurable distance."
        )

    checkpoints = []

    target_miles = interval_miles

    while target_miles < route_distance:

        geometry_target = (
            target_miles / route_distance
        ) * geometry_distance

        coordinate = find_coordinate(
            coordinates,
            geometry_target
        )

        step_hours = get_step_timing(
            route,
            target_miles
        )

        if step_hours is None:
            step_hours = (
                target_miles / route_distance
            ) * travel_time

        checkpoints.append({
            "id": f"{route['id']}-checkpoint-{len(checkpoints) + 1}",
            "name": f"Mile {target_miles:.1f}",
            "highway": "Route corridor",
            "coordinates": coordinate,
            "mileage": round(target_miles, 2),
            "travel_hours_from_start": round(step_hours, 4)
        })

        target_miles += interval_miles

    # Always include the destination checkpoint.
    checkpoints.append({
        "id": f"{route['id']}-destination",
        "name": "Destination",
        "highway": "Route corridor",
        "coordinates": coordinates[-1],
        "mileage": round(route_distance, 2),
        "travel_hours_from_start": round(travel_time, 4)
    })

    # Return all generated checkpoints.
    return checkpoints
