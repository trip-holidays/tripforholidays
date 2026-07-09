from django.contrib import admin

from .models import Enquiry


@admin.register(Enquiry)
class EnquiryAdmin(admin.ModelAdmin):
    list_display = ["name", "email", "package", "num_travelers", "status", "created_at"]
    list_filter = ["status", "created_at"]
    search_fields = ["name", "email", "phone"]
    list_editable = ["status"]
