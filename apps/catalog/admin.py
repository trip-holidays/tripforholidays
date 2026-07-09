from django.contrib import admin

from .models import Country, Package, PackageImage, State


class StateInline(admin.TabularInline):
    model = State
    extra = 1


class PackageImageInline(admin.TabularInline):
    model = PackageImage
    extra = 1


@admin.register(Country)
class CountryAdmin(admin.ModelAdmin):
    list_display = ["name", "order", "is_active"]
    list_filter = ["is_active"]
    search_fields = ["name"]
    prepopulated_fields = {"slug": ("name",)}
    inlines = [StateInline]


@admin.register(State)
class StateAdmin(admin.ModelAdmin):
    list_display = ["name", "country", "is_active"]
    list_filter = ["country", "is_active"]
    search_fields = ["name"]


@admin.register(Package)
class PackageAdmin(admin.ModelAdmin):
    list_display = [
        "title",
        "country",
        "state",
        "price",
        "duration_days",
        "is_featured",
        "is_active",
    ]
    list_filter = ["country", "is_featured", "is_active"]
    search_fields = ["title", "summary"]
    prepopulated_fields = {"slug": ("title",)}
    inlines = [PackageImageInline]


@admin.register(PackageImage)
class PackageImageAdmin(admin.ModelAdmin):
    list_display = ["package", "caption", "order"]
