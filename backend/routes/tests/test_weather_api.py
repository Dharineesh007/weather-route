
from datetime import datetime, timezone
from unittest.mock import MagicMock, patch

import requests
from django.test import SimpleTestCase

from routes.services.weather import (
    _fetch_weather_batch,
    _get_forecasts,
    get_weather_forecasts,
)


class WeatherAPITests(SimpleTestCase):

    def setUp(self):
        self.coordinate = (-118.2437, 34.0522)
        self.start = datetime(2026, 12, 18, 8, 0, tzinfo=timezone.utc)
        self.requested_hours = [self.start]

    def create_api_response(self):
        return {
            "hourly": {
                "time": ["2026-12-18T08:00"],
                "temperature_2m": [25],
                "wind_speed_10m": [10],
                "wind_gusts_10m": [15],
                "rain": [0],
                "snowfall": [0],
                "visibility": [10000],
            }
        }

    @patch("routes.services.weather.requests.get")
    def test_wt07_successful_api_response(self, mock_get):
        response = MagicMock()
        response.json.return_value = self.create_api_response()
        mock_get.return_value = response

        result = _fetch_weather_batch(
            [self.coordinate],
            self.start,
            self.requested_hours,
        )

        response.raise_for_status.assert_called_once()

        weather = result[self.coordinate][0]

        self.assertIsNotNone(weather)
        self.assertEqual(weather["wind_mph"], 10)
        self.assertEqual(weather["rain_in_hr"], 0)

    @patch("routes.services.weather.cache")
    @patch("routes.services.weather.requests.get")
    def test_wt08_api_timeout(self, mock_get, mock_cache):
        mock_cache.get.return_value = None
        mock_get.side_effect = requests.Timeout("API timeout")

        result = _get_forecasts(
            [self.coordinate],
            self.start,
            self.requested_hours,
        )

        self.assertEqual(len(result[self.coordinate]), 73)
        self.assertTrue(
            all(sample is None for sample in result[self.coordinate])
        )

    @patch("routes.services.weather.cache")
    @patch("routes.services.weather.requests.get")
    def test_wt09_http_500_error(self, mock_get, mock_cache):
        mock_cache.get.return_value = None

        response = MagicMock()
        response.raise_for_status.side_effect = requests.HTTPError(
            "HTTP 500 Server Error"
        )
        mock_get.return_value = response

        result = _get_forecasts(
            [self.coordinate],
            self.start,
            self.requested_hours,
        )

        self.assertEqual(len(result[self.coordinate]), 73)
        self.assertTrue(
            all(sample is None for sample in result[self.coordinate])
        )

    @patch("routes.services.weather.requests.get")
    def test_wt10_missing_hourly_data(self, mock_get):
        response = MagicMock()
        response.json.return_value = {}
        mock_get.return_value = response

        with self.assertRaises(ValueError):
            _fetch_weather_batch(
                [self.coordinate],
                self.start,
                self.requested_hours,
            )

    @patch("routes.services.weather._as_utc_datetime")
    @patch("routes.services.weather._get_forecasts")
    def test_wt11_eta_beyond_forecast(
        self,
        mock_forecasts,
        mock_departure,
    ):
        mock_departure.return_value = self.start
        mock_forecasts.return_value = {
            self.coordinate: [None] * 73
        }

        checkpoint = {
            "coordinates": self.coordinate,
            "travel_hours_from_start": 100,
            "mileage": 100,
        }

        result = get_weather_forecasts(
            [[checkpoint]],
            "2026-12-18",
            "08:00",
            self.coordinate,
        )

        self.assertFalse(result[0][0]["weather_available"])
        self.assertIsNone(result[0][0]["weather"])
        self.assertEqual(
            result[0][0]["reason"],
            "Open-Meteo forecast unavailable at ETA.",
        )

    @patch("routes.services.weather.cache")
    @patch("routes.services.weather._fetch_weather_batch")
    def test_wt12_cache_hit(self, mock_fetch, mock_cache):
        cached_samples = [{"wind_mph": 10}]
        mock_cache.get.return_value = {"samples": cached_samples}

        result = _get_forecasts(
            [self.coordinate],
            self.start,
            self.requested_hours,
        )

        self.assertEqual(result[self.coordinate], cached_samples)
        mock_fetch.assert_not_called()

    @patch("routes.services.weather.cache")
    @patch("routes.services.weather._fetch_weather_batch")
    def test_wt13_cache_miss(self, mock_fetch, mock_cache):
        fresh_samples = [{"wind_mph": 12}]
        mock_cache.get.return_value = None
        mock_fetch.return_value = {
            self.coordinate: fresh_samples
        }

        result = _get_forecasts(
            [self.coordinate],
            self.start,
            self.requested_hours,
        )

        self.assertEqual(result[self.coordinate], fresh_samples)
        mock_fetch.assert_called_once()
        mock_cache.set.assert_called_once()


if __name__ == "__main__":
    import unittest
    unittest.main()
