from django.http import JsonResponse


class RejectNulQueryMiddleware:
    """A NUL character in the address makes PostgreSQL raise; answer 400 instead."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if "%00" in request.META.get("QUERY_STRING", "") or "\x00" in request.path:
            return JsonResponse({"message": "Invalid characters in the address."}, status=400)
        return self.get_response(request)
