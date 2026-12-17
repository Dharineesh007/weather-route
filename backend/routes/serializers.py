
from rest_framework import serializers


class RoutingSettingsSerializer(serializers.Serializer):
    max_crosswind_mph = serializers.FloatField(default=38)
    heavy_snow_threshold_in_hr = serializers.FloatField(default=0.35)
    avoid_high_risk_passes = serializers.BooleanField(default=True)
    prioritize_safety_over_speed = serializers.BooleanField(default=True)
    tractor_class = serializers.CharField(
        default="High-Cube Van"
    )


class RouteRequestSerializer(serializers.Serializer):
    origin = serializers.CharField(max_length=255)
    destination = serializers.CharField(max_length=255)
    departure_date = serializers.DateField()
    departure_time = serializers.TimeField()
    load_weight_lbs = serializers.FloatField(min_value=0.01)
    forecast_hour = serializers.IntegerField(
        min_value=0,
        max_value=48,
        default=0
    )
    settings = RoutingSettingsSerializer(required=False)

    def validate(self, data):
        if data['origin'].strip().lower() == data['destination'].strip().lower():
            raise serializers.ValidationError(
                "Origin and destination must be different."
            )
        return data
