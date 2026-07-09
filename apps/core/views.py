import uuid
from pathlib import Path

from django.conf import settings
from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}


class HealthView(APIView):
    """Simple liveness probe."""

    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"status": "ok"})


class FileUploadView(APIView):
    """
    Generic image upload used by the admin dashboard (cover / gallery images).

    Stores the file under MEDIA_ROOT/uploads/ with a uuid-prefixed name and
    returns its public URL. Admin-only.
    """

    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        upload = request.FILES.get("file")
        if not upload:
            return Response(
                {"detail": "No file provided."}, status=status.HTTP_400_BAD_REQUEST
            )
        if upload.content_type not in ALLOWED_IMAGE_TYPES:
            return Response(
                {"detail": f"Unsupported file type: {upload.content_type}."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ext = Path(upload.name).suffix.lower()
        filename = f"{uuid.uuid4().hex}{ext}"
        dest_dir = Path(settings.MEDIA_ROOT) / "uploads"
        dest_dir.mkdir(parents=True, exist_ok=True)
        dest_path = dest_dir / filename
        with open(dest_path, "wb") as fh:
            for chunk in upload.chunks():
                fh.write(chunk)

        file_url = request.build_absolute_uri(f"{settings.MEDIA_URL}uploads/{filename}")
        return Response(
            {"file_url": file_url, "file_name": filename},
            status=status.HTTP_201_CREATED,
        )
