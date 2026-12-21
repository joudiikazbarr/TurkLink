from django.conf import settings
from django.contrib.postgres.fields import ArrayField
from django.db import models
from django.db.models.functions import Now


class Profile(models.Model):
    id = models.BigAutoField(primary_key=True)

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.DO_NOTHING,
        db_column='user_id'
    )

    full_name = models.CharField(
        max_length=100,
        blank=True,
        null=True
    )

    role = models.CharField(max_length=20)

    phone_number = models.CharField(
        max_length=30,
        blank=True,
        null=True
    )

    preferred_language = models.CharField(
        max_length=10,
        blank=True,
        null=True
    )

    created_at = models.DateTimeField(db_default=Now())
    updated_at = models.DateTimeField(db_default=Now())

    class Meta:
        managed = False
        db_table = 'profiles'


class Company(models.Model):
    id = models.BigAutoField(primary_key=True)

    profile = models.OneToOneField(
        Profile,
        on_delete=models.DB_CASCADE,
        db_column='profile_id'
    )

    company_name = models.CharField(max_length=150)

    country = models.CharField(
        max_length=100,
        blank=True,
        null=True
    )

    address = models.TextField(blank=True, null=True)
    verification_status = models.CharField(max_length=20, blank=True, null=True)
    logo_path = models.TextField(blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    business_type = models.CharField(max_length=100, blank=True, null=True)
    industry = models.CharField(max_length=100, blank=True, null=True)
    year_established = models.IntegerField(blank=True, null=True)
    website = models.CharField(max_length=255, blank=True, null=True)
    tax_id = models.CharField(max_length=100, blank=True, null=True)

    export_countries = ArrayField(
        base_field=models.TextField(),
        blank=True,
        null=True
    )

    created_at = models.DateTimeField(db_default=Now())

    class Meta:
        managed = False
        db_table = 'companies'


class Category(models.Model):
    id = models.BigAutoField(primary_key=True)

    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(db_default=Now())

    class Meta:
        managed = False
        db_table = 'categories'


class Product(models.Model):
    id = models.BigAutoField(primary_key=True)

    exporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.DO_NOTHING,
        db_column='exporter_id'
    )

    category = models.ForeignKey(
        Category,
        on_delete=models.DO_NOTHING,
        db_column='category_id'
    )

    name = models.CharField(max_length=150)
    description = models.TextField()
    price = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=10)

    available_quantity = models.DecimalField(
        max_digits=20,
        decimal_places=0
    )

    measurement_unit = models.TextField()
    is_available = models.BooleanField()

    # Path of the product's image in the Supabase Storage bucket
    # "product-images". The database keeps it in products.image_path;
    # there is no separate product_images table.
    image_path = models.TextField(blank=True, null=True)

    created_at = models.DateTimeField(db_default=Now())
    updated_at = models.DateTimeField(db_default=Now())

    class Meta:
        managed = False
        db_table = 'products'


class RFQ(models.Model):
    """An individual Price Request (Supabase table "rfqs").

    One row per product. The Importer is the buyer company; the Exporter
    is the product's exporter (products.exporter_id). The message from the
    Importer is stored in "description".
    """

    id = models.BigAutoField(primary_key=True)

    buyer_company = models.ForeignKey(
        Company,
        on_delete=models.DO_NOTHING,
        db_column='buyer_company_id'
    )

    product = models.ForeignKey(
        Product,
        on_delete=models.DO_NOTHING,
        db_column='product_id'
    )

    description = models.TextField(
        blank=True,
        null=True
    )

    status = models.CharField(max_length=20)

    quantity = models.IntegerField()

    target_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        blank=True,
        null=True
    )

    created_at = models.DateTimeField(db_default=Now())
    updated_at = models.DateTimeField(db_default=Now())

    class Meta:
        managed = False
        db_table = 'rfqs'


class Conversation(models.Model):
    id = models.BigAutoField(primary_key=True)

    importer_company = models.ForeignKey(
        Company,
        on_delete=models.DO_NOTHING,
        db_column='importer_company_id',
        related_name='importer_conversations'
    )

    exporter_company = models.ForeignKey(
        Company,
        on_delete=models.DO_NOTHING,
        db_column='exporter_company_id',
        related_name='exporter_conversations'
    )

    rfq = models.ForeignKey(
        RFQ,
        on_delete=models.DO_NOTHING,
        db_column='rfq_id',
        blank=True,
        null=True
    )

    product = models.ForeignKey(
        Product,
        on_delete=models.DO_NOTHING,
        db_column='product_id',
        blank=True,
        null=True
    )

    created_at = models.DateTimeField(db_default=Now())
    updated_at = models.DateTimeField(db_default=Now())

    class Meta:
        managed = False
        db_table = 'conversations'


class Message(models.Model):
    """A text message in a conversation (the messages table)."""

    id = models.BigAutoField(primary_key=True)

    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.DB_CASCADE,
        db_column='conversation_id',
        related_name='messages'
    )

    sender_company = models.ForeignKey(
        Company,
        on_delete=models.DO_NOTHING,
        db_column='sender_company_id',
        related_name='sent_messages'
    )

    message_text = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(db_default=Now())

    class Meta:
        managed = False
        db_table = 'messages'


class ConversationAttachmentPreview(models.Model):
    """A file a participant attached to a conversation as a preview only
    (the conversation_attachment_previews table; JN-81, Product Owner
    decision: preview-only, saving in Supabase allowed).

    A preview belongs to the uploader's company. It is not a message: it
    has no message_id, is never returned with the conversation's
    messages, and is not shown to the other participant. The file itself
    is in the private Supabase Storage bucket, at storage_path.
    """

    id = models.BigAutoField(primary_key=True)

    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.DB_CASCADE,
        db_column='conversation_id',
        related_name='attachment_previews'
    )

    uploader_company = models.ForeignKey(
        Company,
        on_delete=models.DB_CASCADE,
        db_column='uploader_company_id',
        related_name='attachment_previews'
    )

    file_name = models.CharField(max_length=255)
    storage_path = models.TextField(unique=True)
    file_type = models.CharField(max_length=100)
    file_size = models.IntegerField()
    created_at = models.DateTimeField(db_default=Now())

    class Meta:
        managed = False
        db_table = 'conversation_attachment_previews'
