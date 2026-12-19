from django.urls import path

from .views import ConversationCreateView, ConversationMessagesView

urlpatterns = [
    path("", ConversationCreateView.as_view(), name="conversation-create"),
    path(
        "<int:conversation_id>/messages/",
        ConversationMessagesView.as_view(),
        name="conversation-messages"
    ),
]
