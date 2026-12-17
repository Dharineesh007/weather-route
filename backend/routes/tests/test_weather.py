
from datetime import date, time, timezone
from unittest.mock import patch

from django.test import SimpleTestCase

from routes.services.weather import (
    _as_utc_datetime,
    _weather_at,
)


class WeatherServiceTests(SimpleTestCase):

    def create_hourly_data(self, **overrides):
        hourly = {
            "temperature_2m": [25],
            "wind_speed_10m": [10],
            "wind_gusts_10m": [15],
            "rain": [0],
            "snowfall": [0],
            "visibility": [10000],
        }

        hourly.update(overrides)
        return hourly

    def test_wt01_valid_weather_data(self):
        result = _weather_at(self.create_hourly_data(), 0)

        self.assertIsNotNone(result)
        self.assertEqual(result["wind_mph"], 10)
        self.assertEqual(result["rain_in_hr"], 0)
        self.assertEqual(result["snow_in_hr"], 0)

    def test_wt04_missing_wind(self):
        result = _weather_at(
            self.create_hourly_data(wind_speed_10m=[None]), 0
        )
        self.assertIsNone(result)

    def test_wt05_missing_rain(self):
        result = _weather_at(
            self.create_hourly_data(rain=[None]), 0
        )
        self.assertIsNone(result)

    def test_wt06_missing_snow(self):
        result = _weather_at(
            self.create_hourly_data(snowfall=[None]), 0
        )
        self.assertIsNone(result)

    @patch("routes.services.weather._TIMEZONE_FINDER")
    def test_wt09_timezone_conversion(self, mock_finder):
        mock_finder.timezone_at.return_value = "America/Los_Angeles"

        result = _as_utc_datetime(
            date(2026, 12, 18),
            time(8, 0),
            (-118.2437, 34.0522),
        )

        self.assertEqual(result.tzinfo, timezone.utc)
        self.assertEqual(result.hour, 16)

    @patch("routes.services.weather._TIMEZONE_FINDER")
    def test_timezone_finder_missing_timezone(self, mock_finder):
        mock_finder.timezone_at.return_value = None

        with self.assertRaises(ValueError):
            _as_utc_datetime(
                date(2026, 12, 18),
                time(8, 0),
                (0, 0),
            )


if __name__ == "__main__":
    import unittest
    unittest.main()
