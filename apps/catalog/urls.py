from rest_framework.routers import DefaultRouter

from .views import (
    CountryViewSet,
    PackageImageViewSet,
    PackageViewSet,
    StateViewSet,
)

router = DefaultRouter()
router.register("countries", CountryViewSet, basename="country")
router.register("states", StateViewSet, basename="state")
router.register("packages", PackageViewSet, basename="package")
router.register("package-images", PackageImageViewSet, basename="package-image")

urlpatterns = router.urls
