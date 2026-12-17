
import unittest

from routes.services.risk import (
    classify_wind,
    classify_rain,
    classify_snow,
    assess_checkpoint_risk
)


class RiskClassificationTests(unittest.TestCase):

    def test_wind_thresholds(self):
        cases = [
            (24.99, "Low"),
            (25, "Moderate"),
            (34.99, "Moderate"),
            (35, "High"),
            (44.99, "High"),
            (45, "Severe"),
            (54.99, "Severe"),
            (55, "No Travel")
        ]

        for value, expected in cases:
            with self.subTest(wind=value):
                self.assertEqual(classify_wind(value), expected)

    def test_rain_thresholds(self):
        cases = [
            (0.09, "Low"),
            (0.10, "Moderate"),
            (0.249, "Moderate"),
            (0.25, "High"),
            (0.499, "High"),
            (0.50, "Severe"),
            (1.00, "Severe"),
            (1.01, "No Travel")
        ]

        for value, expected in cases:
            with self.subTest(rain=value):
                self.assertEqual(classify_rain(value), expected)

    def test_snow_thresholds(self):
        cases = [
            (0.49, "Low"),
            (0.50, "Moderate"),
            (0.99, "Moderate"),
            (1.00, "High"),
            (1.99, "High"),
            (2.00, "Severe"),
            (3.00, "Severe"),
            (3.01, "No Travel")
        ]

        for value, expected in cases:
            with self.subTest(snow=value):
                self.assertEqual(classify_snow(value), expected)

    def test_missing_weather(self):
        result = assess_checkpoint_risk(None, 25000)

        self.assertIsNone(result["risk"])
        self.assertFalse(result["weather_available"])

    def test_incomplete_weather(self):
        weather = {
            "wind_mph": 20,
            "rain_in_hr": 0.05,
            "snow_in_hr": None
        }

        result = assess_checkpoint_risk(weather, 25000)

        self.assertIsNone(result["risk"])
        self.assertFalse(result["weather_available"])

    def test_missing_each_required_weather_value(self):
        cases = [
            {
                "wind_mph": None,
                "rain_in_hr": 0,
                "snow_in_hr": 0
            },
            {
                "wind_mph": 0,
                "rain_in_hr": None,
                "snow_in_hr": 0
            },
            {
                "wind_mph": 0,
                "rain_in_hr": 0,
                "snow_in_hr": None
            }
        ]

        for weather in cases:
            with self.subTest(weather=weather):
                result = assess_checkpoint_risk(weather, 25000)

                self.assertIsNone(result["risk"])
                self.assertFalse(result["weather_available"])

    def test_empty_weather(self):
        result = assess_checkpoint_risk({}, 25000)

        self.assertIsNone(result["risk"])
        self.assertFalse(result["weather_available"])

    def test_safe_weather(self):
        weather = {
            "wind_mph": 5,
            "rain_in_hr": 0,
            "snow_in_hr": 0
        }

        result = assess_checkpoint_risk(weather, 25000)

        self.assertEqual(result["risk"], "Low")
        self.assertTrue(result["weather_available"])

    def test_heavy_load_wind_rules(self):
        cases = [
            (45, 30000, "Severe"),
            (45, 30001, "No Travel"),
            (35, 40000, "High"),
            (35, 40001, "Severe"),
            (55, 10000, "No Travel")
        ]

        for wind, load, expected in cases:
            with self.subTest(wind=wind, load=load):
                weather = {
                    "wind_mph": wind,
                    "rain_in_hr": 0,
                    "snow_in_hr": 0
                }

                result = assess_checkpoint_risk(weather, load)

                self.assertEqual(result["risk"], expected)
                self.assertTrue(result["weather_available"])

    def test_worst_weather_condition_wins(self):
        weather = {
            "wind_mph": 20,
            "rain_in_hr": 0.25,
            "snow_in_hr": 2.0
        }

        result = assess_checkpoint_risk(weather, 25000)

        self.assertEqual(result["risk"], "Severe")
        self.assertTrue(result["weather_available"])


if __name__ == "__main__":
    unittest.main()
