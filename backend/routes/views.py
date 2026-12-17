
import logging
import time

from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .serializers import RouteRequestSerializer
from .services.checkpoints import generate_checkpoints
from .services.osrm import RoutingServiceError, get_osrm_routes
from .services.route_evaluator import evaluate_route, recommend_route
from .services.weather import get_weather_forecasts


logger = logging.getLogger(__name__)


@api_view(["POST"])
def plan_route(request):
    serializer = RouteRequestSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            {
                "success": False,
                "errors": serializer.errors,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    request_started = time.monotonic()
    stage = "route processing"

    try:
        data = serializer.validated_data

        stage = "Nominatim geocoding and OSRM routing"
        stage_started = time.monotonic()
        result = get_osrm_routes(data["origin"], data["destination"])
        routes = result["routes"]

        logger.info(
            "route_plan stage=osrm_routing duration_ms=%d alternatives=%d",
            round((time.monotonic() - stage_started) * 1000),
            len(routes),
        )

        stage = "checkpoint generation"
        stage_started = time.monotonic()
        checkpoint_groups = [
            generate_checkpoints(route, interval_miles=25)
            for route in routes
        ]

        if any(not checkpoints for checkpoints in checkpoint_groups):
            raise ValueError("A route did not produce any checkpoints.")

        logger.info(
            "route_plan stage=checkpoint_generation duration_ms=%d "
            "routes=%d checkpoints=%d",
            round((time.monotonic() - stage_started) * 1000),
            len(routes),
            sum(len(checkpoints) for checkpoints in checkpoint_groups),
        )

        stage = "Open-Meteo weather"
        stage_started = time.monotonic()

        weather_groups = get_weather_forecasts(
            checkpoint_groups,
            data["departure_date"],
            data["departure_time"],
            result["origin_coords"],
        )

        if len(weather_groups) != len(routes):
            raise ValueError(
                "Weather service returned a different number of routes."
            )

        logger.info(
            "route_plan stage=open_meteo_weather duration_ms=%d "
            "routes=%d checkpoints=%d available=%d",
            round((time.monotonic() - stage_started) * 1000),
            len(routes),
            sum(len(checkpoints) for checkpoints in weather_groups),
            sum(
                1
                for checkpoints in weather_groups
                for checkpoint in checkpoints
                if checkpoint.get("weather_available")
            ),
        )

        stage = "route risk evaluation"
        stage_started = time.monotonic()
        evaluated_routes = []

        for route, weather_checkpoints in zip(routes, weather_groups):
            route["checkpoints"] = weather_checkpoints

            evaluation = evaluate_route(
                route,
                data["load_weight_lbs"],
            )

            evaluated_routes.append({
                **route,
                **evaluation,
            })

        logger.info(
            "route_plan stage=risk_evaluation duration_ms=%d routes=%d",
            round((time.monotonic() - stage_started) * 1000),
            len(evaluated_routes),
        )

        stage = "route recommendation"
        recommended_route_id = recommend_route(evaluated_routes)

        total_checkpoints = sum(
            len(route["evaluated_checkpoints"])
            for route in evaluated_routes
        )

        available_checkpoints = sum(
            1
            for route in evaluated_routes
            for checkpoint in route["evaluated_checkpoints"]
            if checkpoint.get("weather_available")
        )

        if available_checkpoints < total_checkpoints:
            message = (
                "Routes calculated, but Open-Meteo forecast data is unavailable "
                f"for {total_checkpoints - available_checkpoints} of "
                f"{total_checkpoints} checkpoints. Affected route safety "
                "cannot be verified."
            )
        elif recommended_route_id:
            message = "Routes evaluated and recommendation generated."
        else:
            message = (
                "No route is safe to recommend with the available weather data."
            )

        logger.info(
            "route_plan stage=complete duration_ms=%d recommended=%s",
            round((time.monotonic() - request_started) * 1000),
            recommended_route_id or "none",
        )

        return Response({
            "success": True,
            "origin_coords": result["origin_coords"],
            "destination_coords": result["destination_coords"],
            "recommended_route_id": recommended_route_id,
            "routes": evaluated_routes,
            "message": message,
        })

    except RoutingServiceError as error:
        logger.warning(
            "route_plan stage=%s service=%s failed duration_ms=%d reason=%s",
            stage,
            error.service,
            round((time.monotonic() - request_started) * 1000),
            str(error),
        )

        return Response(
            {
                "success": False,
                "service": error.service,
                "message": str(error),
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    except (ValueError, KeyError, TypeError) as error:
        logger.warning(
            "route_plan stage=%s failed duration_ms=%d reason=%s",
            stage,
            round((time.monotonic() - request_started) * 1000),
            str(error),
        )

        return Response(
            {
                "success": False,
                "stage": stage,
                "message": str(error),
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    except Exception:
        logger.exception(
            "route_plan stage=%s failed duration_ms=%d",
            stage,
            round((time.monotonic() - request_started) * 1000),
        )

        return Response(
            {
                "success": False,
                "stage": stage,
                "message": "An unexpected backend error occurred.",
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
