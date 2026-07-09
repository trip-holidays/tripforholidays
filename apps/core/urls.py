from django.urls import path

from .views import FileUploadView, HealthView

urlpatterns = [
    path("health/", HealthView.as_view(), name="health"),
    path("files/upload/", FileUploadView.as_view(), name="file-upload"),
]
