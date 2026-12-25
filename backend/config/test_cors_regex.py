import re

from django.test import SimpleTestCase, override_settings

PATTERN = r"^https://studify(-[a-z0-9-]+)?-dhananjaysarns-projects\.vercel\.app$"


@override_settings(CORS_ALLOWED_ORIGIN_REGEXES=[PATTERN])
class VercelOriginTests(SimpleTestCase):
    def allowed(self, origin):
        return self.client.options("/health/", HTTP_ORIGIN=origin, HTTP_ACCESS_CONTROL_REQUEST_METHOD="GET").has_header("access-control-allow-origin")

    def test_own_deployments_only(self):
        self.assertTrue(self.allowed("https://studify-bllw5bv0y-dhananjaysarns-projects.vercel.app"))
        self.assertTrue(self.allowed("https://studify-dhananjaysarns-projects.vercel.app"))
        for other in ("https://studify-evil.vercel.app", "https://studify-dhananjaysarns-projects.vercel.app.evil.com"):
            self.assertFalse(self.allowed(other))
