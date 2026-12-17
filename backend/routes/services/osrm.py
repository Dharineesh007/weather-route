
import logging
import threading
import time

import requests
from django.core.cache import cache


logger = logging.getLogger(__name__)

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
OSRM_URL = "https://router.project-osrm.org/route/v1/driving"
NOMINATIM_TIMEOUT = (3, 8)
OSRM_TIMEOUT = (3, 20)
NOMINATIM_MIN_INTERVAL_SECONDS = 1.0

HEADERS = {
    "User-Agent": "WeatherRoute/1.0 (routing assessment project)"
}

_nominatim_lock = threading.Lock()
_last_nominatim_request = 0.0


class RoutingServiceError(Exception):
    def __init__(self, service, message):
        super().__init__(message)
        self.service = service


def _nominatim_cache_key(place):
    normalized = " ".join(place.casefold().split())
    return f"weatherroute:nominatim:{normalized}"


def _nominatim_request(params):
    global _last_nominatim_request

    with _nominatim_lock:
        elapsed = time.monotonic() - _last_nominatim_request
        if _last_nominatim_request and elapsed < NOMINATIM_MIN_INTERVAL_SECONDS:
            time.sleep(NOMINATIM_MIN_INTERVAL_SECONDS - elapsed)

        _last_nominatim_request = time.monotonic()
        return requests.get(
            NOMINATIM_URL,
            params=params,
            headers=HEADERS,
            timeout=NOMINATIM_TIMEOUT,
        )


def geocode_location(place):
    place = " ".join(place.split())
    cache_key = _nominatim_cache_key(place)
    cached = cache.get(cache_key)

    if cached is not None:
        return tuple(cached)

    try:
        response = _nominatim_request({
            "q": place,
            "format": "json",
            "limit": 1,
        })
        response.raise_for_status()
        results = response.json()
    except requests.RequestException as error:
        raise RoutingServiceError(
            "Nominatim",
            "Nominatim geocoding request failed.",
        ) from error

    if not results:
        raise ValueError(f"Location not found: {place}")

    location = (
        float(results[0]["lon"]),
        float(results[0]["lat"]),
    )

    cache.set(cache_key, location, 60 * 60 * 24 * 30)

    return location


def get_osrm_routes(origin, destination):
    geocoding_started = time.monotonic()
    origin_coords = geocode_location(origin)
    destination_coords = geocode_location(destination)
    logger.info(
        "route_plan stage=nominatim_geocoding duration_ms=%d",
        round((time.monotonic() - geocoding_started) * 1000),
    )

    coordinates = (
        f"{origin_coords[0]},{origin_coords[1]};"
        f"{destination_coords[0]},{destination_coords[1]}"
    )

    url = f"{OSRM_URL}/{coordinates}"

    try:
        response = requests.get(
            url,
            params={
                "alternatives": "3",
                "overview": "full",
                "geometries": "geojson",
                "steps": "true",
            },
            timeout=OSRM_TIMEOUT,
        )
        response.raise_for_status()
        data = response.json()
    except requests.RequestException as error:
        raise RoutingServiceError(
            "OSRM",
            "OSRM route calculation request failed.",
        ) from error

    if not isinstance(data, dict):
        raise RoutingServiceError(
            "OSRM",
            "OSRM returned an invalid route response.",
        )

    if data.get("code") != "Ok":
        raise RoutingServiceError(
            "OSRM",
            data.get("message", "OSRM could not calculate the route."),
        )

    routes = []

    for index, route in enumerate(data["routes"]):
        routes.append({
            "id": f"osrm-route-{index + 1}",
            "name": f"Route Option {index + 1}",
            "distance_miles": route["distance"] / 1609.344,
            "travel_time_hours": route["duration"] / 3600,
            "coordinates": route["geometry"]["coordinates"],
            "legs": route["legs"]
        })

    return {
        "origin_coords": origin_coords,
        "destination_coords": destination_coords,
        "routes": routes
    }
