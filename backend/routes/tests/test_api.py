
from unittest.mock import patch

from rest_framework.test import APITestCase


class RoutePlanAPITests(APITestCase):

    URL = "/api/routes/plan/"

    def setUp(self):
        self.payload = {
            "origin": "Coimbatore",
            "destination": "Chennai",
            "departure_date": "2026-12-18",
            "departure_time": "08:00:00",
            "load_weight_lbs": 20000,
        }

        self.route = {
            "id": "route-1",
            "distance_miles": 300,
            "duration_hours": 6,
        }

        self.origin_coords = (76.9558, 11.0168)
        self.destination_coords = (80.2707, 13.0827)

        self.checkpoints = [
            {
                "coordinates": (77.0, 11.1),
                "travel_hours_from_start": 1,
                "mileage": 50,
            },
            {
                "coordinates": (78.0, 12.0),
                "travel_hours_from_start": 3,
                "mileage": 150,
            },
        ]

        self.patches = [
            patch(
                "routes.views.get_osrm_routes",
                return_value={
                    "routes": [self.route.copy()],
                    "origin_coords": self.origin_coords,
                    "destination_coords": self.destination_coords,
                },
            ),
            patch(
                "routes.views.generate_checkpoints",
                return_value=self.checkpoints,
            ),
            patch("routes.views.get_weather_forecasts"),
            patch("routes.views.evaluate_route"),
            patch("routes.views.recommend_route"),
        ]

        self.mocks = [item.start() for item in self.patches]

        for item in self.patches:
            self.addCleanup(item.stop)

        (
            self.mock_osrm,
            self.mock_checkpoints,
            self.mock_weather,
            self.mock_evaluate,
            self.mock_recommend,
        ) = self.mocks

        self.set_weather_coverage([True, True])

    def set_weather_coverage(self, availability):
        weather_checkpoints = []

        for checkpoint, available in zip(
            self.checkpoints, availability
        ):
            weather_checkpoints.append({
                **checkpoint,
                "weather_available": available,
                "weather": (
                    {
                        "wind_mph": 10,
                        "rain_in_hr": 0,
                        "snow_in_hr": 0,
                    }
                    if available
                    else None
                ),
            })

        self.mock_weather.return_value = [weather_checkpoints]

        self.mock_evaluate.side_effect = (
            lambda route, load: {
                "evaluated_checkpoints": route["checkpoints"],
                "weather_coverage_complete": all(availability),
                "safety_status": (
                    "Cleared for Dispatch"
                    if all(availability)
                    else "Incomplete Weather Data"
                ),
            }
        )

        self.mock_recommend.return_value = "route-1"

    def test_api01_valid_route_request(self):
        response = self.client.post(
            self.URL,
            self.payload,
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["success"])
        self.assertEqual(
            response.data["recommended_route_id"],
            "route-1",
        )
        self.assertEqual(len(response.data["routes"]), 1)

    def test_api02_long_distance_route_request(self):
        self.route["distance_miles"] = 2500

        response = self.client.post(
            self.URL,
            self.payload,
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["success"])
        self.mock_weather.assert_called_once()

    def test_api03_partial_weather_coverage(self):
        self.set_weather_coverage([True, False])
        self.mock_recommend.return_value = None

        response = self.client.post(
            self.URL,
            self.payload,
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["success"])
        self.assertIsNone(response.data["recommended_route_id"])
        self.assertIn("unavailable", response.data["message"].lower())

    def test_api04_zero_weather_coverage(self):
        self.set_weather_coverage([False, False])
        self.mock_recommend.return_value = None

        response = self.client.post(
            self.URL,
            self.payload,
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["success"])
        self.assertIsNone(response.data["recommended_route_id"])
        self.assertIn("2 of 2 checkpoints", response.data["message"])

    def test_api05_incomplete_route_is_not_recommended(self):
        self.set_weather_coverage([True, False])
        self.mock_recommend.return_value = None

        response = self.client.post(
            self.URL,
            self.payload,
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.data["recommended_route_id"])

        evaluated_routes = self.mock_recommend.call_args[0][0]
        self.assertEqual(len(evaluated_routes), 1)
        self.assertFalse(
            evaluated_routes[0]["weather_coverage_complete"]
        )

    def test_api06_invalid_departure_date(self):
        invalid_payload = {
            **self.payload,
            "departure_date": "not-a-date",
        }

        response = self.client.post(
            self.URL,
            invalid_payload,
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(response.data["success"])
        self.mock_osrm.assert_not_called()

    def test_api07_invalid_load_weight(self):
        invalid_payload = {
            **self.payload,
            "load_weight_lbs": 0,
        }

        response = self.client.post(
            self.URL,
            invalid_payload,
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(response.data["success"])
        self.mock_osrm.assert_not_called()

    def test_api08_missing_required_fields(self):
        response = self.client.post(
            self.URL,
            {
                "origin": "Coimbatore",
                "destination": "Chennai",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(response.data["success"])
        self.mock_osrm.assert_not_called()


if __name__ == "__main__":
    import unittest
    unittest.main()
