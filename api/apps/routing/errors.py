class PlanningError(Exception):
    status = 422
    code = "planning_error"

    def __init__(self, detail: str):
        super().__init__(detail)
        self.detail = detail


class LocationNotFound(PlanningError):
    code = "location_not_found"


class OutsideUSA(PlanningError):
    code = "outside_usa"


class NoReachableStation(PlanningError):
    code = "no_reachable_station"


class RoutingUnavailable(PlanningError):
    status = 503
    code = "routing_unavailable"


class NoRouteFound(PlanningError):
    code = "no_route_found"
