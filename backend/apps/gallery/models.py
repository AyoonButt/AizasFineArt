from django.db import models
from django.urls import reverse
from django.utils.text import slugify
from django.contrib.auth.models import User
from PIL import Image
import os
import uuid

# Import services for business logic
from .services import (
    artwork_cache_service,
    artwork_transformation_service, 
    artwork_business_service,
    artwork_lumaprints_service
)


class Tag(models.Model):
    """Tags for artwork categorization and filtering"""
    name = models.CharField(max_length=50, unique=True)
    slug = models.SlugField(unique=True, blank=True)
    color = models.CharField(max_length=7, default='#6B7280', help_text="Hex color for tag display")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['name']
    
    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)
    
    def __str__(self):
        return self.name


class PrintOption(models.Model):
    """Print size and material options for artworks"""
    PAPER_TYPE_CHOICES = [
        ('fine_art_paper', 'Fine Art Paper'),
        ('canvas', 'Canvas'),
    ]
    
    artwork = models.ForeignKey('Artwork', on_delete=models.CASCADE, related_name='print_options')
    size = models.CharField(max_length=20, help_text="e.g., '8x10', '11x14', '16x20'")
    
    # Updated pricing structure
    base_price = models.DecimalField(max_digits=8, decimal_places=2, help_text="Base price for Fine Art Paper")
    canvas_upcharge = models.DecimalField(max_digits=8, decimal_places=2, default=0, help_text="Additional cost for Canvas option")
    
    # Border support
    supports_borders = models.BooleanField(default=True, help_text="Whether this size supports border options")
    
    # Legacy fields (keep for backwards compatibility during migration)
    material = models.CharField(max_length=50, blank=True, help_text="Legacy field - will be removed")
    price = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True, help_text="Legacy field - will be removed")
    
    description = models.TextField(blank=True, help_text="Additional details about this print option")
    is_available = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)
    
    class Meta:
        ordering = ['artwork', 'display_order', 'base_price']
        unique_together = ['artwork', 'size']  # Simplified since we no longer have material variations
    
    def get_paper_price(self, paper_type):
        """Get price for specific paper type"""
        if paper_type == 'canvas':
            return self.base_price + self.canvas_upcharge
        return self.base_price  # Fine Art Paper (default)
    
    def __str__(self):
        canvas_price = self.base_price + self.canvas_upcharge
        return f"{self.artwork.title} - {self.size} (Fine Art: ${self.base_price}, Canvas: ${canvas_price})"


class Category(models.Model):
    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True, blank=True)
    description = models.TextField(blank=True)
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "Categories"
        ordering = ['display_order', 'name']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name

    def get_absolute_url(self):
        return reverse('artwork:category_detail', kwargs={'slug': self.slug})


class Series(models.Model):
    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True, blank=True)
    description = models.TextField(blank=True)
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='series')
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "Series"
        ordering = ['display_order', 'name']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.category.name} - {self.name}"

    def get_absolute_url(self):
        return reverse('artwork:series_detail', kwargs={'category_slug': self.category.slug, 'slug': self.slug})


class Artwork(models.Model):
    MEDIUM_CHOICES = [
        ('watercolor', 'Watercolor'),
        ('oil', 'Oil'),
        ('mixed', 'Mixed Media'),
        ('digital', 'Digital'),
        ('acrylic', 'Acrylic'),
    ]

    TYPE_CHOICES = [
        ('original', 'Original'),
        ('print', 'Print'),
        ('gallery', 'Gallery'),
    ]
    

    title = models.CharField(max_length=200)
    slug = models.SlugField(unique=True, blank=True)
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='artworks')
    series = models.ForeignKey(Series, on_delete=models.SET_NULL, null=True, blank=True, related_name='artworks')
    
    # Artwork details
    medium = models.CharField(max_length=20, choices=MEDIUM_CHOICES)
    dimensions_width = models.DecimalField(max_digits=6, decimal_places=2, help_text="Width in inches")
    dimensions_height = models.DecimalField(max_digits=6, decimal_places=2, help_text="Height in inches")
    year_created = models.PositiveIntegerField()
    
    # Descriptions
    description = models.TextField()
    inspiration = models.TextField(blank=True, help_text="Story behind the artwork")
    technique_notes = models.TextField(blank=True, help_text="Technical details about creation")
    
    # Pricing and availability
    original_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, help_text="Price for original artwork (required when type is 'original')")
    original_available = models.BooleanField(default=True, help_text="Whether the original artwork is available for purchase")
    type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='original', help_text="Artwork type - Original, Print, or Gallery")
    edition_info = models.CharField(max_length=200, blank=True, help_text="Edition information (limited edition, etc.)")
    
    # Artist story and personal connection
    story = models.TextField(blank=True, help_text="Personal story behind the artwork")
    
    # Images - 5 specific images (1 main + 4 frames)
    main_image_url = models.URLField(default='https://via.placeholder.com/800x600?text=Artwork', help_text="Primary artwork image URL")
    frame1_image_url = models.URLField(blank=True, default='', help_text="First frame variant image URL")
    frame2_image_url = models.URLField(blank=True, default='', help_text="Second frame variant image URL")
    frame3_image_url = models.URLField(blank=True, default='', help_text="Third frame variant image URL")
    frame4_image_url = models.URLField(blank=True, default='', help_text="Fourth frame variant image URL")
    
    # Cached resolved URLs (to avoid API calls during template rendering)
    _cached_image_url = models.TextField(blank=True, default='', help_text="Cached resolved image URL")
    _cached_thumbnail_url = models.TextField(blank=True, default='', help_text="Cached thumbnail URL")
    _cached_frame_urls = models.JSONField(default=dict, blank=True, help_text="Cached frame image URLs")  
    _url_cache_expires = models.DateTimeField(null=True, blank=True, help_text="When cached URLs expire")
    
    # Performance optimization tracking
    last_accessed = models.DateTimeField(null=True, blank=True, help_text="When artwork was last accessed for cache priority")
    
    # SEO and metadata
    meta_description = models.CharField(max_length=160, blank=True)
    alt_text = models.CharField(max_length=125, blank=True, help_text="Alt text for primary image")
    
    # Additional metadata
    lumaprints_product_id = models.CharField(max_length=100, blank=True, help_text="Lumaprints product ID for prints")
    views = models.PositiveIntegerField(default=0)
    favorites = models.PositiveIntegerField(default=0, help_text="Number of times added to wishlist")
    
    # Tags for filtering and discovery
    tags = models.ManyToManyField('Tag', blank=True, related_name='artworks')
    
    # Management
    display_order = models.PositiveIntegerField(default=0)
    is_featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-is_featured', 'display_order', '-created_at']
        indexes = [
            # Cache refresh optimization indexes
            models.Index(fields=['is_featured', '_url_cache_expires'], name='art_feat_cache_idx'),
            models.Index(fields=['is_active', 'last_accessed'], name='art_active_access_idx'),
            models.Index(fields=['is_active', '_url_cache_expires'], name='art_active_cache_idx'),
            models.Index(fields=['is_featured', 'is_active'], name='art_feat_active_idx'),
            # Performance indexes for common queries
            models.Index(fields=['is_active', 'is_featured', 'category'], name='art_active_feat_cat_idx'),
            models.Index(fields=['is_active', 'created_at'], name='art_active_created_idx'),
        ]

    def clean(self):
        from django.core.exceptions import ValidationError
        
        # Validate original_price is required for original artworks
        if self.type == 'original' and not self.original_price:
            raise ValidationError({'original_price': 'Original price is required when artwork type is "original".'})
    
    def save(self, *args, **kwargs):
        # Check if this is an update and if LumaPrints sync is needed
        is_update = self.pk is not None
        needs_luma_sync = False
        old_instance = None
        
        # For updates, get the old instance to compare key fields
        if is_update:
            try:
                old_instance = Artwork.objects.get(pk=self.pk)
                # Check if key LumaPrints fields changed
                luma_sync_fields = ['title', 'description', 'main_image_url', 'type', 'is_active']
                needs_luma_sync = any(
                    getattr(self, field) != getattr(old_instance, field)
                    for field in luma_sync_fields
                )
                
                # Handle type changes
                old_type = old_instance.type
                new_type = self.type
                
                # If changing FROM print to something else, delete LumaPrints product
                if old_type == 'print' and new_type != 'print' and old_instance.lumaprints_product_id:
                    self._handle_type_change('delete_product', old_instance)
                
                # If changing TO print from something else, create LumaPrints product
                elif old_type != 'print' and new_type == 'print':
                    needs_luma_sync = True  # Force sync for new print conversion
                    
            except Artwork.DoesNotExist:
                pass
        
        # Only run full_clean if we're not bypassing validation (for supabase URLs)
        skip_validation = kwargs.pop('skip_validation', False)
        if not skip_validation:
            # Temporarily store supabase URLs and replace with dummy URLs for validation
            supabase_urls = {}
            for field in ['main_image_url', 'frame1_image_url', 'frame2_image_url', 'frame3_image_url', 'frame4_image_url']:
                value = getattr(self, field)
                if value and value.startswith('supabase://'):
                    supabase_urls[field] = value
                    setattr(self, field, 'https://example.com/temp.jpg')
            
            # Run model validation with dummy URLs
            self.full_clean()
            
            # Restore the actual supabase URLs
            for field, url in supabase_urls.items():
                setattr(self, field, url)
        
        if not self.slug:
            self.slug = slugify(f"{self.title}-{self.year_created}")
        
        # Ensure slug uniqueness
        if Artwork.objects.filter(slug=self.slug).exclude(pk=self.pk).exists():
            self.slug = f"{self.slug}-{self.pk or 'new'}"
        
        super().save(*args, **kwargs)
        
        # TEMPORARILY DISABLED: LumaPrints sync was causing Django startup hangs
        # Re-enable after debugging server startup issues
        # Handle LumaPrints synchronization after save
        # if self.type == 'print' and needs_luma_sync:
        #     if self.lumaprints_product_id:
        #         # Update existing product
        #         self._sync_with_lumaprints('update')
        #     else:
        #         # Create new product (new artwork or type conversion)
        #         self._sync_with_lumaprints('create')

    def delete(self, *args, **kwargs):
        """Override delete to handle LumaPrints cleanup"""
        # TEMPORARILY DISABLED: LumaPrints sync was causing issues
        # Delete from LumaPrints if it's a print artwork
        # if self.type == 'print' and self.lumaprints_product_id:
        #     self._sync_with_lumaprints('delete')
        
        super().delete(*args, **kwargs)
    
    def _sync_with_lumaprints(self, action):
        """Handle LumaPrints synchronization in background thread"""
        artwork_lumaprints_service.sync_with_lumaprints(self, action)
    
    def _handle_type_change(self, action, old_instance):
        """Handle LumaPrints operations when artwork type changes"""
        artwork_lumaprints_service.handle_type_change(self, action, old_instance)

    def get_image(self, size='gallery', expires_in=86400):
        """Get signed URL for private bucket with transformations and optimized caching"""
        return artwork_transformation_service.get_transformed_image_url(self, size, expires_in)
    
    def get_simple_signed_url(self, expires_in=3600):
        """Get signed URL with multi-tier caching for sub-second performance"""
        return artwork_cache_service.get_signed_url(self, expires_in)
    
    # Removed _schedule_background_refresh - using simple just-in-time refresh instead
    
    # Removed _schedule_frame_refresh - using simple just-in-time refresh instead
    
    # Cache metrics removed - simpler just-in-time refresh doesn't need complex tracking
    
    def get_cached_thumbnail_url(self, expires_in=3600):
        """Get cached thumbnail URL with just-in-time refresh"""
        if not self.main_image_url:
            return None
            
        # Use the same just-in-time refresh system as simple signed URLs
        # This provides caching benefits and automatic refresh when expired
        return self.get_simple_signed_url(expires_in)
    
    @property
    def image_url(self):
        """Get displayable URL for templates - optimized thumbnails for shop/gallery"""
        # Use cached thumbnail URL with fallback to simple signed URL
        return self.get_cached_thumbnail_url()
    
    @property
    def thumbnail_url(self):
        """Get thumbnail URL for templates"""
        # Use cached thumbnail URL for performance
        return self.get_cached_thumbnail_url()
    
    def get_frame_simple_url(self, frame_num):
        """Get frame URL with multi-tier caching for sub-second performance"""
        return artwork_cache_service.get_frame_signed_url(self, frame_num)
    
    @property
    def gallery_url(self):
        """Get gallery size URL for templates"""
        # TEMPORARILY DISABLED: Supabase calls causing Django startup hangs
        # return self.get_image('gallery')
        return self.main_image_url  # Return raw URL for now
    
    # Removed refresh_url_cache - no longer needed with just-in-time refresh
    
    def get_frame_image(self, frame_num, size='gallery', expires_in=86400):
        """Get signed URL for frame image with transformations and optimized caching"""
        return artwork_transformation_service.get_transformed_frame_url(self, frame_num, size, expires_in)

    @property
    def all_images(self):
        """Get all 5 artwork images in order (main + 4 frames)"""
        return artwork_business_service.get_all_image_urls(self)
    
    @property
    def all_images_transformed(self):
        """Get all images with proper URL transformation"""
        images = []
        
        # Add main image
        main_img = self.get_image('gallery')
        if main_img:
            images.append(main_img)
        
        # Add frame images
        for i in range(1, 5):
            frame_img = self.get_frame_image(i, 'gallery')
            if frame_img:
                images.append(frame_img)
        
        return images
    
    @property
    def all_images_thumbnails(self):
        """Get all images as thumbnails with proper URL transformation"""
        images = []
        
        # Add main image thumbnail
        main_thumb = self.get_image('thumbnail')
        if main_thumb:
            images.append(main_thumb)
        
        # Add frame image thumbnails
        for i in range(1, 5):
            frame_thumb = self.get_frame_image(i, 'thumbnail')
            if frame_thumb:
                images.append(frame_thumb)
        
        return images
    
    @property
    def frame_images(self):
        """Get just the 4 frame images"""
        return artwork_business_service.get_frame_images(self)
    
    @property
    def artist_name(self):
        """Return artist name (default to Aiza)"""
        return "Aiza"
    
    @property
    def dimensions(self):
        """Return dimensions as dict for template access"""
        return artwork_business_service.get_dimensions_dict(self)
    
    @property
    def aspect_ratio(self):
        """Calculate aspect ratio for responsive layouts"""
        return artwork_business_service.calculate_aspect_ratio(self)

    def __str__(self):
        return f"{self.title} ({self.year_created})"

    def get_absolute_url(self):
        # Primary detail URL for individual artwork pages (full details)
        if self.category:
            return reverse('artwork:detail', kwargs={'category_slug': self.category.slug, 'slug': self.slug})
        return f"/artwork/uncategorized/{self.slug}/"
    
    def get_display_url(self):
        # Display URL for gallery view (full-resolution image focus)
        if self.category:
            return reverse('artwork:display', kwargs={'category_slug': self.category.slug, 'slug': self.slug})
        return f"/artwork/display/uncategorized/{self.slug}/"

    @property
    def dimensions_display(self):
        return artwork_business_service.calculate_dimensions_display(self)

    def is_original_available(self):
        """Check if original artwork is available for purchase"""
        return artwork_business_service.is_original_available(self)

    @property
    def prints_available(self):
        """Check if prints are available for this artwork"""
        return artwork_business_service.are_prints_available(self)

    @property
    def is_available(self):
        return artwork_business_service.is_available(self)

    @property
    def price_display(self):
        return artwork_business_service.get_price_display(self)


class ArtworkView(models.Model):
    """Track artwork page views for analytics"""
    artwork = models.ForeignKey(Artwork, on_delete=models.CASCADE, related_name='artwork_views')
    ip_address = models.GenericIPAddressField()
    user_agent = models.TextField(blank=True)
    referrer = models.URLField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=['artwork', 'timestamp']),
        ]


class ArtworkInquiry(models.Model):
    """Handle inquiries about specific artworks"""
    artwork = models.ForeignKey(Artwork, on_delete=models.CASCADE, related_name='inquiries')
    name = models.CharField(max_length=100)
    email = models.EmailField()
    phone = models.CharField(max_length=20, blank=True)
    message = models.TextField()
    inquiry_type = models.CharField(max_length=20, choices=[
        ('purchase', 'Purchase Inquiry'),
        ('general', 'General Question'),
        ('print', 'Print Inquiry'),
    ], default='general')
    
    is_responded = models.BooleanField(default=False)
    response_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Inquiry about {self.artwork.title} from {self.name}"


# UserProfile, Wishlist, Order, and OrderItem models belong in their respective apps


class CacheMetric(models.Model):
    """Tracks cache performance metrics"""
    
    METRIC_TYPES = [
        ('hit', 'Cache Hit'),
        ('miss', 'Cache Miss'),
        ('warming_success', 'Cache Warming Success'),
        ('warming_failure', 'Cache Warming Failure'),
        ('refresh_proactive', 'Proactive Refresh'),
        ('refresh_reactive', 'Reactive Refresh'),
        ('api_call', 'External API Call'),
        ('thread_pool_task', 'Thread Pool Task'),
    ]
    
    metric_type = models.CharField(max_length=20, choices=METRIC_TYPES)
    artwork_id = models.IntegerField(null=True, blank=True)
    response_time_ms = models.FloatField(null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)
    metadata = models.JSONField(default=dict, blank=True)
    
    class Meta:
        indexes = [
            models.Index(fields=['metric_type', 'timestamp']),
            models.Index(fields=['artwork_id', 'timestamp']),
            models.Index(fields=['timestamp']),
        ]
    
    def __str__(self):
        return f"{self.metric_type} - {self.timestamp}"