from django.urls import path

from .views import (
    ConversationAttachmentsView,
    ConversationCreateView,
    ConversationMessagesView
)

urlpatterns = [
    path("", ConversationCreateView.as_view(), name="conversation-create"),
    path(
        "<int:conversation_id>/messages/",
        ConversationMessagesView.as_view(),
        name="conversation-messages"
    ),
    path(
        "<int:conversation_id>/attachments/",
        ConversationAttachmentsView.as_view(),
        name="conversation-attachments"
    ),
]
