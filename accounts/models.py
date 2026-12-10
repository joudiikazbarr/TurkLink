from django.db import models
from django.contrib.auth.models import AbstractUser


class User(AbstractUser):

    class Role(models.TextChoices):
        IMPORTER = 'importer', 'Importer'
        EXPORTER = 'exporter', 'Exporter'

    role = models.CharField(
        max_length=10,
        choices=Role.choices
    )