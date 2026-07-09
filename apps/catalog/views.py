from rest_framework import viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser

from .models import Country, Package, PackageImage, State
from .serializers import (
    CountrySerializer,
    PackageDetailSerializer,
    PackageImageSerializer,
    PackageListSerializer,
    StateSerializer,
)


class CountryViewSet(viewsets.ModelViewSet):
    serializer_class = CountrySerializer
    lookup_field = "slug"
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    filterset_fields = ["is_active"]
    search_fields = ["name"]
    ordering_fields = ["order", "name"]

    def get_queryset(self):
        qs = Country.objects.prefetch_related("states")
        # Anonymous visitors only see active countries.
        if not self.request.user.is_authenticated:
            qs = qs.filter(is_active=True)
        return qs


class StateViewSet(viewsets.ModelViewSet):
    serializer_class = StateSerializer
    queryset = State.objects.select_related("country")
    filterset_fields = ["country", "is_active"]
    search_fields = ["name"]


class PackageViewSet(viewsets.ModelViewSet):
    lookup_field = "slug"
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    filterset_fields = ["country", "state", "is_featured", "is_active"]
    search_fields = ["title", "summary", "country__name", "state__name"]
    ordering_fields = ["price", "created_at", "title"]

    def get_queryset(self):
        qs = Package.objects.select_related("country", "state").prefetch_related(
            "images"
        )
        if not self.request.user.is_authenticated:
            qs = qs.filter(is_active=True)
        return qs

    def get_serializer_class(self):
        if self.action == "list":
            return PackageListSerializer
        return PackageDetailSerializer

    def perform_create(self, serializer):
        package = serializer.save()
        self._save_gallery(package)

    def perform_update(self, serializer):
        package = serializer.save()
        self._save_gallery(package)

    def _save_gallery(self, package):
        """Attach any gallery images uploaded alongside the package."""
        files = self.request.FILES.getlist("gallery_images")
        start = package.images.count()
        for idx, image in enumerate(files):
            PackageImage.objects.create(
                package=package, image=image, order=start + idx
            )


class PackageImageViewSet(viewsets.ModelViewSet):
    """Manage individual gallery images (delete / reorder)."""

    serializer_class = PackageImageSerializer
    queryset = PackageImage.objects.select_related("package")
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    filterset_fields = ["package"]
