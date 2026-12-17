import json
from pathlib import Path
from urllib.parse import urlencode

from django.http import HttpResponse
from django.urls import reverse
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .errors import PlanningError
from .planner import MOCKS, plan_route
from .serializers import RouteRequestSerializer

MAP_PAGE = (Path(__file__).parent / "map.html").read_text()


@api_view(["POST"])
def route(request):
    params = RouteRequestSerializer(data=request.data)
    params.is_valid(raise_exception=True)
    try:
        plan, meta = plan_route(**params.validated_data)
    except PlanningError as e:
        return Response({"error": e.code, "detail": e.detail}, status=e.status)
    map_url = request.build_absolute_uri(
        f"{reverse('route-map')}?{urlencode(params.validated_data)}"
    )
    return Response(
        {**plan.to_dict(), "map_url": map_url, "meta": meta, "mocked": [vars(m) for m in MOCKS]}
    )


@api_view(["GET"])
def route_map(request):
    params = RouteRequestSerializer(data=request.query_params)
    params.is_valid(raise_exception=True)
    try:
        plan, _ = plan_route(**params.validated_data)
    except PlanningError as e:
        return Response({"error": e.code, "detail": e.detail}, status=e.status)
    data = json.dumps(plan.to_dict()).replace("</", "<\\/")
    return HttpResponse(MAP_PAGE.replace("__PLAN__", data), content_type="text/html")
