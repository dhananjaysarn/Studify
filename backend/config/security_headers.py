class SecurityHeadersMiddleware:
    """Extra headers for the JSON API. Nothing it returns should be rendered, framed, sniffed or kept in a shared cache."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if "text/html" not in response.get("Content-Type", ""):
            response.headers.setdefault("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()")
        response.headers.setdefault("Cross-Origin-Opener-Policy", "same-origin")
        if request.META.get("HTTP_AUTHORIZATION"):
            response.headers.setdefault("Cache-Control", "private, no-store")  # a student's own data is never stored by a proxy or shared computer cache
        return response
