from django.urls import path
from .views import RegisterView, LoginView, LogoutView, SessionView, ProtectedView

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('session/', SessionView.as_view(), name='session'),
    path('protected/', ProtectedView.as_view(), name='protected'),
]