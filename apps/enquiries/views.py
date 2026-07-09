from rest_framework import viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated

from .models import Enquiry
from .serializers import EnquirySerializer


class EnquiryViewSet(viewsets.ModelViewSet):
    """
    Visitors can create enquiries (open). Listing, updating status and deleting
    are admin-only.
    """

    queryset = Enquiry.objects.select_related("package")
    serializer_class = EnquirySerializer
    filterset_fields = ["status", "package"]
    search_fields = ["name", "email", "phone"]
    ordering_fields = ["created_at", "status"]

    def get_permissions(self):
        if self.action == "create":
            return [AllowAny()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        # Force new enquiries to start as "New" regardless of input.
        serializer.save(status="New")
