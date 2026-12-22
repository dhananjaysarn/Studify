"""Walks every API route: hostile input must never crash, and user B must never touch user A's rows."""
import datetime
import uuid

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import models, transaction
from django.urls import URLPattern, URLResolver, get_resolver
from rest_framework.test import APITestCase

OWNER_FIELDS = ("student", "owner", "user")


def routes(patterns=None, prefix=""):
    for p in patterns if patterns is not None else get_resolver().url_patterns:
        path = prefix + str(p.pattern)
        if isinstance(p, URLResolver):
            yield from routes(p.url_patterns, path)
        elif isinstance(p, URLPattern):
            yield path, p


def fill(path):
    import re
    path = path.replace("^", "").replace("$", "")
    path = re.sub(r"\(\?P<\w+>[^)]*\)", "1", path)
    return "/" + re.sub(r"<(?:\w+:)?\w+>", "1", path)


def api_paths():
    return sorted({fill(p) for p, _ in routes() if p.startswith("api/v1/") and "format" not in p})


def make(model, owner, depth=0):
    """A minimal valid row of `model` belonging to `owner`."""
    values = {}
    for f in model._meta.fields:
        if f.primary_key or getattr(f, "auto_now", False) or getattr(f, "auto_now_add", False):
            continue
        if f.is_relation:
            if f.name in OWNER_FIELDS:
                values[f.name] = owner
            elif not f.null and depth < 3:
                values[f.name] = make(f.related_model, owner, depth + 1)
            continue
        if f.has_default() or f.null:
            continue
        if f.choices:
            values[f.name] = f.choices[0][0]
        elif isinstance(f, models.DateTimeField):
            values[f.name] = datetime.datetime(2026, 1, 1, tzinfo=datetime.timezone.utc)
        elif isinstance(f, models.DateField):
            values[f.name] = datetime.date(2026, 1, 1)
        elif isinstance(f, models.TimeField):
            values[f.name] = datetime.time(9, 0)
        elif isinstance(f, (models.IntegerField, models.DecimalField, models.FloatField)):
            values[f.name] = 1
        elif isinstance(f, models.JSONField):
            values[f.name] = {}
        else:
            values[f.name] = uuid.uuid4().hex[: min(f.max_length or 20, 20)]
    return model.objects.create(**values)


class ApiSafetyTests(APITestCase):
    def setUp(self):
        self.a = get_user_model().objects.create_user("owner_a", password="x")
        self.b = get_user_model().objects.create_user("intruder_b", password="x")

    def test_hostile_input_never_crashes_the_server(self):
        self.client.force_authenticate(self.a)
        self.client.raise_request_exception = False
        query = "?limit=abc&page=-1&q=%00&subject=%00&category=%00&ordering=zzz&days=abc&id=abc"
        bodies = [{}, [1], "text", {"type": {"a": 1}, "title": "\u0000", "name": ["x"], "id": "abc", "text": 5,
                                    "content": None, "message": {}, "subject": 9, "amount": "NaN", "date": "x"}]
        crashes = []
        for path in api_paths():
            cache.clear()  # otherwise rate limits hide later routes
            r = self.client.get(path + query)
            if r.status_code == 500:
                crashes.append(("GET", path))
            for body in bodies:
                for method in ("post", "patch"):
                    cache.clear()
                    with transaction.atomic():
                        r = getattr(self.client, method)(path, body, format="json")
                        if r.status_code == 500:
                            crashes.append((method.upper(), path))
                        transaction.set_rollback(True)
        self.assertEqual(sorted(set(crashes)), [])

    def test_no_route_lets_another_user_read_change_or_delete_my_rows(self):
        checked, leaks = 0, []
        self.client.force_authenticate(self.b)
        for path, pattern in routes():
            view = getattr(pattern.callback, "cls", None)
            queryset = getattr(view, "queryset", None)
            meta = getattr(getattr(view, "serializer_class", None), "Meta", None)
            model = queryset.model if queryset is not None else getattr(meta, "model", None)
            if not path.startswith("api/v1/") or model is None or "(?P<pk>" not in path or "format" in path:
                continue
            if not any(f.name in OWNER_FIELDS for f in model._meta.fields):
                continue
            try:
                with transaction.atomic():
                    row = make(model, self.a)
            except Exception:  # noqa: BLE001 - reported through the count below
                continue
            url = fill(path.replace("(?P<pk>[^/.]+)", str(row.pk)))
            checked += 1
            public = model.__name__ == "Review"  # testimonials are meant to be read by everyone
            for method in (("patch", "put", "delete") if public else ("get", "patch", "put", "delete")):
                status = getattr(self.client, method)(url, {}, format="json").status_code
                if status < 300:
                    leaks.append((method.upper(), url, model.__name__, status))
            if not model.objects.filter(pk=row.pk).exists():
                leaks.append(("DELETED", url))
        print(f"\n[api-safety] ownership checked on {checked} detail routes")
        self.assertGreater(checked, 15)
        self.assertEqual(leaks, [])
