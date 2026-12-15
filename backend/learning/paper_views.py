from django.db.models import Q
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from accounts.admin_views import audit
from accounts.models import Role
from accounts.permissions import HasRole, get_role

from .models import PaperItem

MAX_PDF = 10 * 1024 * 1024
MOD = (Role.MODERATOR, Role.ADMIN, Role.SUPER_ADMIN)


class PaperSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()
    owner_name = serializers.SerializerMethodField()

    class Meta:
        model = PaperItem
        fields = ("id", "title", "board", "subject", "semester", "year", "kind", "file", "url", "source", "rights_confirmed", "status", "file_url", "owner_name", "created_at")
        read_only_fields = ("status", "file_url", "owner_name", "created_at")
        extra_kwargs = {"file": {"write_only": True, "required": False}}

    def get_file_url(self, o):
        req = self.context.get("request")
        return req.build_absolute_uri(o.file.url) if o.file and req else (o.file.url if o.file else "")

    def get_owner_name(self, o): return o.owner.get_full_name() or o.owner.username

    def validate_year(self, v):
        if v is not None and not 1990 <= v <= 2100:
            raise serializers.ValidationError("Enter a valid year.")
        return v

    def validate_url(self, v):
        if v and not v.lower().startswith("https://"):
            raise serializers.ValidationError("Only https links are allowed.")
        return v

    def validate_file(self, f):
        if f.size > MAX_PDF:
            raise serializers.ValidationError("PDF must be under 10 MB.")
        head = f.read(5); f.seek(0)
        if head != b"%PDF-":  # trust the bytes, not the filename
            raise serializers.ValidationError("Only PDF files are accepted.")
        return f

    def validate(self, data):
        if not data.get("rights_confirmed"):
            raise serializers.ValidationError({"rights_confirmed": "Confirm you have the right to share this."})
        if not data.get("source", "").strip():
            raise serializers.ValidationError({"source": "Say where this paper comes from."})
        if not data.get("file") and not data.get("url"):
            raise serializers.ValidationError("Attach a PDF or give an https link.")
        return data


class PaperViewSet(viewsets.ModelViewSet):
    serializer_class = PaperSerializer
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        u = self.request.user
        qs = PaperItem.objects.select_related("owner")
        qs = qs if get_role(u) in MOD else qs.filter(Q(status="approved") | Q(owner=u))
        p = self.request.query_params
        for key in ("board", "semester", "kind"):
            if p.get(key):
                qs = qs.filter(**{f"{key}__iexact": p[key]})
        if p.get("year", "").isdigit():
            qs = qs.filter(year=int(p["year"]))
        q = p.get("q", "").strip()
        return qs.filter(Q(subject__icontains=q) | Q(title__icontains=q)) if q else qs

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def destroy(self, request, *args, **kwargs):
        item = self.get_object()
        if item.owner_id != request.user.id and get_role(request.user) not in MOD:
            return Response({"message": "Not allowed."}, status=status.HTTP_403_FORBIDDEN)
        item.file.delete(save=False); item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"], permission_classes=[HasRole.of(*MOD)])
    def review(self, request, pk=None):
        item = self.get_object()
        d = request.data.get("decision")
        if d not in ("approved", "rejected"):
            return Response({"message": "decision must be approved or rejected."}, status=status.HTTP_400_BAD_REQUEST)
        item.status = d; item.save(update_fields=["status"])
        audit(request, f"paper_{d}", item.owner, paper_id=item.id)
        return Response(PaperSerializer(item, context={"request": request}).data)
