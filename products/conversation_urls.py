from django.urls import path

from .views import ConversationCreateView

urlpatterns = [
    path("", ConversationCreateView.as_view(), name="conversation-create"),
]
