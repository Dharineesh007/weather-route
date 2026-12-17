
import logging
import math
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

import requests
from django.core.cache import cache
from timezonefinder import TimezoneFinder


logger = logging.getLogger(__name__)

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
WEATHER_CACHE_SECONDS = 600
WEATHER_BATCH_SIZE = 25
WEATHER_WORKERS = 3
WEATHER_TIMEOUT = (3, 12)
FORECAST_HOURS = 72

_TIMEZONE_FINDER = TimezoneFinder()

HOURLY_FIELDS = (
    "temperature_2m",
    "wind_speed_10m",
    "wind_gusts_10m",
    "rain",
    "snowfall",
    "visibility",
)


def _as_utc_datetime(departure_date, departure_time, origin_coordinates):
    if isinstance(departure_date, str):
        departure_date = datetime.strptime(
            departure_date, "%Y-%m-%d"
        ).date()

    if isinstance(departure_time, str):
        departure_time = time.fromisoformat(departure_time)

    longitude, latitude = origin_coordinates

    timezone_name = _TIMEZONE_FINDER.timezone_at(
        lng=float(longitude),
        lat=float(latitude),
    )

    if not timezone_name:
        raise ValueError(
            "Could not determine the timezone for the origin location."
        )

    try:
        local_timezone = ZoneInfo(timezone_name)
    except ZoneInfoNotFoundError as error:
        raise ValueError(
            f"Timezone data is unavailable for {timezone_name}."
        ) from error

    local_departure = datetime.combine(
        departure_date,
        departure_time,
        tzinfo=local_timezone,
    )

    return local_departure.astimezone(timezone.utc)


def _coordinate_key(coordinates):
    longitude, latitude = coordinates
    return round(float(longitude), 5), round(float(latitude), 5)


def _cache_key(coordinate, start):
    longitude, latitude = coordinate
    return (
        "weatherroute:open-meteo:"
        f"{latitude:.5f}:{longitude:.5f}:{start.isoformat()}"
    )


def _empty_hourly_samples():
    return [None] * (FORECAST_HOURS + 1)


def _to_float(values, index):
    if index is None or index >= len(values) or values[index] is None:
        return None

    try:
        value = float(values[index])
    except (TypeError, ValueError):
        return None

    return value if math.isfinite(value) else None


def _weather_at(hourly, index):
    if index is None:
        return None

    temperature = _to_float(hourly.get("temperature_2m", []), index)
    wind = _to_float(hourly.get("wind_speed_10m", []), index)
    gust = _to_float(hourly.get("wind_gusts_10m", []), index)
    rain = _to_float(hourly.get("rain", []), index)
    snow = _to_float(hourly.get("snowfall", []), index)
    visibility = _to_float(hourly.get("visibility", []), index)

    # Wind, rain and snow are required for risk assessment.
    if any(value is None for value in (wind, rain, snow)):
        return None

    return {
        "temperature_f": temperature,
        "wind_mph": wind,
        "wind_gust_mph": gust,
        "rain_in_hr": rain,
        "snow_in_hr": snow / 2.54,
        "visibility_miles": (
            visibility / 1609.344
            if visibility is not None
            else None
        ),
    }


def _parse_location_forecast(payload, requested_hours):
    hourly = payload.get("hourly")

    if not isinstance(hourly, dict):
        raise ValueError("Open-Meteo response did not contain hourly data.")

    times = hourly.get("time")

    if not isinstance(times, list):
        raise ValueError("Open-Meteo response did not contain hourly times.")

    indexed_times = {}

    for index, value in enumerate(times):
        timestamp = datetime.fromisoformat(
            value.replace("Z", "+00:00")
        )

        if timestamp.tzinfo is None:
            timestamp = timestamp.replace(tzinfo=timezone.utc)

        indexed_times[timestamp.astimezone(timezone.utc)] = index

    samples = []

    for requested_time in requested_hours:
        index = indexed_times.get(requested_time)

        samples.append(
            _weather_at(hourly, index)
            if index is not None
            else None
        )

    return samples


def _fetch_weather_batch(coordinates, start, requested_hours):
    params = {
        "latitude": ",".join(str(latitude) for _, latitude in coordinates),
        "longitude": ",".join(str(longitude) for longitude, _ in coordinates),
        "hourly": ",".join(HOURLY_FIELDS),
        "start_date": start.date().isoformat(),
        "end_date": requested_hours[-1].date().isoformat(),
        "timezone": "UTC",
        "temperature_unit": "fahrenheit",
        "wind_speed_unit": "mph",
        "precipitation_unit": "inch",
    }

    response = requests.get(
        OPEN_METEO_URL,
        params=params,
        timeout=WEATHER_TIMEOUT,
    )

    response.raise_for_status()
    payload = response.json()

    if len(coordinates) == 1 and isinstance(payload, dict):
        locations = [payload]
    elif isinstance(payload, list):
        locations = payload
    else:
        raise ValueError("Open-Meteo returned an unexpected batch response.")

    if len(locations) != len(coordinates):
        raise ValueError(
            "Open-Meteo returned a different number of locations than requested."
        )

    return {
        coordinate: _parse_location_forecast(location, requested_hours)
        for coordinate, location in zip(coordinates, locations)
    }


def _get_forecasts(coordinates, start, requested_hours):
    forecasts = {}
    missing = []

    for coordinate in coordinates:
        cached = cache.get(_cache_key(coordinate, start))

        if isinstance(cached, dict) and isinstance(cached.get("samples"), list):
            forecasts[coordinate] = cached["samples"]
        else:
            missing.append(coordinate)

    batches = [
        missing[index:index + WEATHER_BATCH_SIZE]
        for index in range(0, len(missing), WEATHER_BATCH_SIZE)
    ]

    if not batches:
        return forecasts

    with ThreadPoolExecutor(max_workers=WEATHER_WORKERS) as executor:
        futures = {
            executor.submit(
                _fetch_weather_batch,
                batch,
                start,
                requested_hours,
            ): batch
            for batch in batches
        }

        for future in as_completed(futures):
            batch = futures[future]

            try:
                batch_forecasts = future.result()

            except (requests.RequestException, ValueError, TypeError) as error:
                logger.warning(
                    "Open-Meteo batch failed for %d coordinates: %s",
                    len(batch),
                    error,
                )

                for coordinate in batch:
                    forecasts[coordinate] = _empty_hourly_samples()

                continue

            for coordinate, samples in batch_forecasts.items():
                forecasts[coordinate] = samples

                cache.set(
                    _cache_key(coordinate, start),
                    {"samples": samples},
                    WEATHER_CACHE_SECONDS,
                )

    return forecasts


def get_weather_forecasts(
    checkpoint_groups,
    departure_date,
    departure_time,
    origin_coordinates,
):
    departure = _as_utc_datetime(
        departure_date,
        departure_time,
        origin_coordinates,
    )

    start = departure.replace(
        minute=0,
        second=0,
        microsecond=0,
    )

    requested_hours = [
        start + timedelta(hours=offset)
        for offset in range(FORECAST_HOURS + 1)
    ]

    coordinates = []
    seen_coordinates = set()

    for checkpoints in checkpoint_groups:
        for checkpoint in checkpoints:
            key = _coordinate_key(checkpoint["coordinates"])

            if key not in seen_coordinates:
                seen_coordinates.add(key)
                coordinates.append(key)

    forecasts = _get_forecasts(
        coordinates,
        start,
        requested_hours,
    )

    result = []

    for checkpoints in checkpoint_groups:
        weathered_checkpoints = []

        for checkpoint in checkpoints:
            coordinate = _coordinate_key(checkpoint["coordinates"])

            samples = forecasts.get(
                coordinate,
                _empty_hourly_samples(),
            )

            hourly_forecast = [
                {
                    "hour_offset": offset,
                    "weather_time": sample_time.isoformat(),
                    "weather_available": weather is not None,
                    "weather": weather,
                    **(
                        {}
                        if weather is not None
                        else {
                            "reason": "Open-Meteo forecast unavailable."
                        }
                    ),
                }
                for offset, (sample_time, weather) in enumerate(
                    zip(requested_hours, samples)
                )
            ]

            travel_hours = float(
                checkpoint["travel_hours_from_start"]
            )

            arrival_offset = round(
                (departure - start).total_seconds() / 3600
                + travel_hours
            )

            arrival_weather = (
                samples[arrival_offset]
                if 0 <= arrival_offset < len(samples)
                else None
            )

            weathered_checkpoints.append({
                **checkpoint,
                "weather_available": arrival_weather is not None,
                "weather_time": (
                    requested_hours[arrival_offset].isoformat()
                    if arrival_weather is not None
                    else None
                ),
                "weather": arrival_weather,
                "hourly_forecast": hourly_forecast,
                **(
                    {}
                    if arrival_weather is not None
                    else {
                        "reason": "Open-Meteo forecast unavailable at ETA."
                    }
                ),
            })

        result.append(weathered_checkpoints)

    return result
