
RISK_ORDER = {
    "Low": 1,
    "Moderate": 2,
    "High": 3,
    "Severe": 4,
    "No Travel": 5
}


def classify_wind(wind_mph):

    if wind_mph is None:
        return None

    if wind_mph >= 55:
        return "No Travel"
    elif wind_mph >= 45:
        return "Severe"
    elif wind_mph >= 35:
        return "High"
    elif wind_mph >= 25:
        return "Moderate"
    else:
        return "Low"


def classify_rain(rain_in_hr):

    if rain_in_hr is None:
        return None

    if rain_in_hr > 1.00:
        return "No Travel"
    elif rain_in_hr >= 0.50:
        return "Severe"
    elif rain_in_hr >= 0.25:
        return "High"
    elif rain_in_hr >= 0.10:
        return "Moderate"
    else:
        return "Low"


def classify_snow(snow_in_hr):

    if snow_in_hr is None:
        return None

    if snow_in_hr > 3.00:
        return "No Travel"
    elif snow_in_hr >= 2.00:
        return "Severe"
    elif snow_in_hr >= 1.00:
        return "High"
    elif snow_in_hr >= 0.50:
        return "Moderate"
    else:
        return "Low"


def assess_checkpoint_risk(weather, load_weight_lbs):

    if not weather:
        return {
            "risk": None,
            "weather_available": False,
            "reason": "Weather data unavailable."
        }

    wind = weather.get("wind_mph")
    rain = weather.get("rain_in_hr")
    snow = weather.get("snow_in_hr")

    # All three measurements are required.
    if wind is None or rain is None or snow is None:
        return {
            "risk": None,
            "weather_available": False,
            "reason": "Incomplete weather measurements."
        }

    wind_risk = classify_wind(wind)
    rain_risk = classify_rain(rain)
    snow_risk = classify_snow(snow)

    risks = [
        wind_risk,
        rain_risk,
        snow_risk
    ]

    worst_risk = max(
        risks,
        key=lambda risk: RISK_ORDER[risk]
    )

    # Apply truck load-weight rules.
    if wind >= 55:
        worst_risk = "No Travel"

    elif wind >= 45 and load_weight_lbs > 30000:
        worst_risk = "No Travel"

    elif wind >= 35 and load_weight_lbs > 40000:
        worst_risk = max(
            [worst_risk, "Severe"],
            key=lambda risk: RISK_ORDER[risk]
        )

    return {
        "risk": worst_risk,
        "weather_available": True,
        "wind_risk": wind_risk,
        "rain_risk": rain_risk,
        "snow_risk": snow_risk
    }
