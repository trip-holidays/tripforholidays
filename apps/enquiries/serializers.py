from rest_framework import serializers

from .models import Enquiry


class EnquirySerializer(serializers.ModelSerializer):
    package_title = serializers.CharField(source="package.title", read_only=True)

    class Meta:
        model = Enquiry
        fields = [
            "id",
            "name",
            "email",
            "phone",
            "package",
            "package_title",
            "travel_date",
            "num_travelers",
            "message",
            "status",
            "created_at",
        ]
        read_only_fields = ["created_at"]
        # status is admin-managed; a visitor cannot set it on create.
        extra_kwargs = {"status": {"required": False}}
