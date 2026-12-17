
from .risk import assess_checkpoint_risk, RISK_ORDER


def evaluate_route(route, load_weight_lbs):
    checkpoints = route["checkpoints"]

    previous_mileage = 0.0

    severe_miles = 0.0
    high_miles = 0.0
    no_travel_miles = 0.0
    weighted_risk = 0.0
    evaluated_miles = 0.0
    unavailable_miles = 0.0

    evaluated_checkpoints = []

    for checkpoint in checkpoints:
        segment_miles = max(
            0.0,
            checkpoint["mileage"] - previous_mileage
        )

        previous_mileage = checkpoint["mileage"]

        weather = checkpoint.get("weather")

        assessment = assess_checkpoint_risk(
            weather,
            load_weight_lbs
        )

        risk = assessment["risk"]

        evaluated = {
            **checkpoint,
            "risk": risk,
            "risk_details": assessment
        }

        evaluated_checkpoints.append(evaluated)

        if risk is None:
            unavailable_miles += segment_miles
            continue

        evaluated_miles += segment_miles
        weighted_risk += RISK_ORDER[risk] * segment_miles

        if risk == "Severe":
            severe_miles += segment_miles

        elif risk == "High":
            high_miles += segment_miles

        elif risk == "No Travel":
            no_travel_miles += segment_miles

    total_distance = route["distance_miles"]

    covered_miles = evaluated_miles + unavailable_miles

    uncovered_miles = max(
        0.0,
        total_distance - covered_miles
    )

    distance_difference = abs(
        total_distance - covered_miles
    )

    average_risk = (
        weighted_risk / evaluated_miles
        if evaluated_miles > 0 else None
    )

    distance_coverage_complete = distance_difference <= 0.1

    coverage_complete = (
        unavailable_miles < 0.01
        and distance_coverage_complete
    )

    if not coverage_complete:
        safety_status = "Incomplete Weather Data"
    elif no_travel_miles > 0:
        safety_status = "Route Closed / Hold"
    elif severe_miles > 0:
        safety_status = "Delay Recommended"
    elif high_miles > 0:
        safety_status = "Proceed with Caution"
    else:
        safety_status = "Cleared for Dispatch"

    return {
        "id": route["id"],
        "name": route["name"],
        "distance_miles": round(total_distance, 2),
        "travel_time_hours": route["travel_time_hours"],
        "severe_risk_miles": round(severe_miles, 2),
        "high_risk_miles": round(high_miles, 2),
        "no_travel_miles": round(no_travel_miles, 2),
        "average_risk_score": (
            round(average_risk, 2)
            if average_risk is not None else None
        ),
        "evaluated_miles": round(evaluated_miles, 2),
        "unavailable_miles": round(unavailable_miles, 2),
        "uncovered_miles": round(uncovered_miles, 2),
        "weather_coverage_complete": coverage_complete,
        "safety_status": safety_status,
        "evaluated_checkpoints": evaluated_checkpoints
    }


def recommend_route(evaluated_routes):
    safe_routes = [
        route for route in evaluated_routes
        if route["weather_coverage_complete"]
        and route["no_travel_miles"] == 0
    ]

    if not safe_routes:
        return None

    recommended = min(
        safe_routes,
        key=lambda route: (
            route["severe_risk_miles"],
            route["high_risk_miles"],
            route["average_risk_score"],
            route["travel_time_hours"]
        )
    )

    return recommended["id"]
