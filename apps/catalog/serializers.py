import json

from rest_framework import serializers

from .models import Country, Package, PackageImage, State


class StateSerializer(serializers.ModelSerializer):
    country_name = serializers.CharField(source="country.name", read_only=True)

    class Meta:
        model = State
        fields = ["id", "country", "country_name", "name", "slug", "is_active"]
        read_only_fields = ["slug"]


class CountrySerializer(serializers.ModelSerializer):
    states = StateSerializer(many=True, read_only=True)
    package_count = serializers.SerializerMethodField()

    class Meta:
        model = Country
        fields = [
            "id",
            "name",
            "slug",
            "image",
            "description",
            "order",
            "is_active",
            "states",
            "package_count",
        ]
        read_only_fields = ["slug"]

    def get_package_count(self, obj):
        return obj.packages.filter(is_active=True).count()


class PackageImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = PackageImage
        fields = ["id", "package", "image", "caption", "order"]


class JSONStringFieldsMixin:
    """
    When a request arrives as multipart/form-data (QueryDict), list/JSON fields
    come through as strings. Parse the declared fields back into Python objects
    so ModelSerializer validation sees real lists.
    """

    json_list_fields: list = []

    def to_internal_value(self, data):
        if hasattr(data, "getlist"):  # QueryDict from multipart form
            # Build a plain dict: assigning a list back into a QueryDict and
            # reading it via .get() collapses it to the last element, so we
            # cannot mutate the QueryDict in place.
            plain = {key: data.get(key) for key in data.keys()}
            for field in self.json_list_fields:
                raw = plain.get(field)
                if isinstance(raw, str) and raw.strip():
                    try:
                        plain[field] = json.loads(raw)
                    except ValueError:
                        pass
            data = plain
        return super().to_internal_value(data)


class PackageListSerializer(serializers.ModelSerializer):
    """Light serializer for cards / list views."""

    country_name = serializers.CharField(source="country.name", read_only=True)
    state_name = serializers.CharField(source="state.name", read_only=True)

    class Meta:
        model = Package
        fields = [
            "id",
            "title",
            "slug",
            "country",
            "country_name",
            "state",
            "state_name",
            "price",
            "duration_days",
            "duration_nights",
            "cover_image",
            "summary",
            "is_featured",
            "is_active",
        ]


class PackageDetailSerializer(JSONStringFieldsMixin, serializers.ModelSerializer):
    """Full serializer for detail view + create/update."""

    json_list_fields = ["highlights", "inclusions", "exclusions", "itinerary"]

    country_name = serializers.CharField(source="country.name", read_only=True)
    state_name = serializers.CharField(source="state.name", read_only=True)
    images = PackageImageSerializer(many=True, read_only=True)

    class Meta:
        model = Package
        fields = [
            "id",
            "title",
            "slug",
            "country",
            "country_name",
            "state",
            "state_name",
            "price",
            "duration_days",
            "duration_nights",
            "cover_image",
            "summary",
            "description",
            "highlights",
            "inclusions",
            "exclusions",
            "itinerary",
            "is_featured",
            "is_active",
            "images",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["slug", "created_at", "updated_at"]
