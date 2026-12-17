
import unittest

from routes.services.route_evaluator import (
    evaluate_route,
    recommend_route
)


class RouteEvaluatorTests(unittest.TestCase):

    def create_route(self, checkpoints):
        return {
            "id": "route1",
            "name": "Test Route",
            "distance_miles": 30,
            "travel_time_hours": 2,
            "checkpoints": checkpoints
        }

    def test_route_risk_calculation(self):
        checkpoints = [
            {
                "mileage": 10,
                "weather": {
                    "wind_mph": 20,
                    "rain_in_hr": 0,
                    "snow_in_hr": 0
                }
            },
            {
                "mileage": 20,
                "weather": {
                    "wind_mph": 20,
                    "rain_in_hr": 0.25,
                    "snow_in_hr": 0
                }
            },
            {
                "mileage": 30,
                "weather": {
                    "wind_mph": 45,
                    "rain_in_hr": 0,
                    "snow_in_hr": 0
                }
            }
        ]

        result = evaluate_route(self.create_route(checkpoints), 25000)

        self.assertEqual(result["severe_risk_miles"], 10)
        self.assertEqual(result["high_risk_miles"], 10)
        self.assertEqual(result["average_risk_score"], 2.67)
        self.assertTrue(result["weather_coverage_complete"])
        self.assertEqual(result["safety_status"], "Delay Recommended")

    def test_route_with_no_travel_weather(self):
        checkpoints = [
            {
                "mileage": 10,
                "weather": {
                    "wind_mph": 55,
                    "rain_in_hr": 0,
                    "snow_in_hr": 0
                }
            }
        ]

        route = self.create_route(checkpoints)
        route["distance_miles"] = 10

        result = evaluate_route(route, 25000)

        self.assertEqual(result["no_travel_miles"], 10)
        self.assertEqual(result["safety_status"], "Route Closed / Hold")

    def test_route_with_unavailable_weather(self):
        checkpoints = [
            {"mileage": 10, "weather": None},
            {
                "mileage": 30,
                "weather": {
                    "wind_mph": 20,
                    "rain_in_hr": 0,
                    "snow_in_hr": 0
                }
            }
        ]

        result = evaluate_route(self.create_route(checkpoints), 25000)

        self.assertEqual(result["unavailable_miles"], 10)
        self.assertFalse(result["weather_coverage_complete"])
        self.assertEqual(
            result["safety_status"],
            "Incomplete Weather Data"
        )

    def test_all_checkpoints_weather_unavailable(self):
        checkpoints = [
            {"mileage": 10, "weather": None},
            {"mileage": 20, "weather": None},
            {"mileage": 30, "weather": None}
        ]

        result = evaluate_route(self.create_route(checkpoints), 25000)

        self.assertEqual(result["unavailable_miles"], 30)
        self.assertFalse(result["weather_coverage_complete"])
        self.assertEqual(
            result["safety_status"],
            "Incomplete Weather Data"
        )

    def test_incomplete_route_distance_is_detected(self):
        checkpoints = [
            {
                "mileage": 10,
                "weather": {
                    "wind_mph": 20,
                    "rain_in_hr": 0,
                    "snow_in_hr": 0
                }
            },
            {
                "mileage": 20,
                "weather": {
                    "wind_mph": 20,
                    "rain_in_hr": 0,
                    "snow_in_hr": 0
                }
            }
        ]

        route = self.create_route(checkpoints)

        result = evaluate_route(route, 25000)

        self.assertEqual(result["evaluated_miles"], 20)
        self.assertEqual(result["uncovered_miles"], 10)
        self.assertFalse(result["weather_coverage_complete"])
        self.assertEqual(
            result["safety_status"],
            "Incomplete Weather Data"
        )

    def test_fully_safe_route(self):
        checkpoints = [
            {
                "mileage": 10,
                "weather": {
                    "wind_mph": 5,
                    "rain_in_hr": 0,
                    "snow_in_hr": 0
                }
            },
            {
                "mileage": 20,
                "weather": {
                    "wind_mph": 10,
                    "rain_in_hr": 0,
                    "snow_in_hr": 0
                }
            },
            {
                "mileage": 30,
                "weather": {
                    "wind_mph": 15,
                    "rain_in_hr": 0,
                    "snow_in_hr": 0
                }
            }
        ]

        result = evaluate_route(self.create_route(checkpoints), 25000)

        self.assertEqual(result["average_risk_score"], 1.0)
        self.assertTrue(result["weather_coverage_complete"])
        self.assertEqual(
            result["safety_status"],
            "Cleared for Dispatch"
        )

    def create_evaluated_route(
        self,
        route_id,
        severe,
        high,
        average,
        travel_time,
        no_travel=0,
        complete=True
    ):
        return {
            "id": route_id,
            "severe_risk_miles": severe,
            "high_risk_miles": high,
            "average_risk_score": average,
            "travel_time_hours": travel_time,
            "no_travel_miles": no_travel,
            "weather_coverage_complete": complete
        }

    def test_recommendation_prioritizes_severe_miles(self):
        routes = [
            self.create_evaluated_route("A", 20, 0, 2, 5),
            self.create_evaluated_route("B", 10, 10, 3, 8)
        ]

        self.assertEqual(recommend_route(routes), "B")

    def test_recommendation_prioritizes_high_miles(self):
        routes = [
            self.create_evaluated_route("A", 0, 20, 2, 5),
            self.create_evaluated_route("B", 0, 10, 3, 8)
        ]

        self.assertEqual(recommend_route(routes), "B")

    def test_recommendation_prioritizes_average_risk(self):
        routes = [
            self.create_evaluated_route("A", 0, 0, 2.5, 5),
            self.create_evaluated_route("B", 0, 0, 1.5, 8)
        ]

        self.assertEqual(recommend_route(routes), "B")

    def test_recommendation_uses_travel_time_as_final_tiebreaker(self):
        routes = [
            self.create_evaluated_route("A", 0, 0, 1.5, 8),
            self.create_evaluated_route("B", 0, 0, 1.5, 5)
        ]

        self.assertEqual(recommend_route(routes), "B")

    def test_routes_with_no_travel_are_excluded(self):
        routes = [
            self.create_evaluated_route(
                "A", 0, 0, 1, 3, no_travel=10
            ),
            self.create_evaluated_route("B", 0, 5, 2, 5)
        ]

        self.assertEqual(recommend_route(routes), "B")

    def test_incomplete_weather_routes_are_excluded(self):
        routes = [
            self.create_evaluated_route(
                "A", 0, 0, 1, 3, complete=False
            ),
            self.create_evaluated_route("B", 0, 5, 2, 5)
        ]

        self.assertEqual(recommend_route(routes), "B")

    def test_no_eligible_route_returns_none(self):
        routes = [
            self.create_evaluated_route(
                "A", 0, 0, 1, 3, no_travel=10
            ),
            self.create_evaluated_route(
                "B", 0, 0, 1, 4, complete=False
            )
        ]

        self.assertIsNone(recommend_route(routes))


if __name__ == "__main__":
    unittest.main()
