"""
Artwork services for handling image uploads and processing
"""
import os
import uuid
from PIL import Image
from django.core.files.uploadedfile import InMemoryUploadedFile
from django.conf import settings


class ArtworkImageService:
    """Service for handling artwork image uploads"""
    
    def __init__(self):
        self.max_size = 10 * 1024 * 1024  # 10MB
        self.allowed_formats = ['JPEG', 'JPG', 'PNG', 'WEBP']
        self.max_dimension = 2400  # Max width or height
    
    def process_image_upload(self, artwork, field_name, uploaded_file):
        """
        Process an uploaded image file and return the URL to store
        
        Args:
            artwork: Artwork instance
            field_name: Name of the image field (main_image_file, frame1_image_file, etc.)
            uploaded_file: Django UploadedFile instance
            
        Returns:
            str: URL to store in the artwork field, or None if upload failed
        """
        if not uploaded_file:
            return None
            
        try:
            # Validate file
            if not self._validate_file(uploaded_file):
                raise ValueError("Invalid image file")
            
            # Process image
            processed_image = self._process_image(uploaded_file)
            
            # Generate unique filename
            filename = self._generate_filename(artwork, field_name, uploaded_file.name)
            
            # For now, return a placeholder URL structure
            # In production, this would upload to Supabase and return the actual URL
            # Example: supabase://artwork-images/artwork-123/main-uuid.webp
            supabase_url = f"supabase://artwork-images/{artwork.slug or 'new'}/{filename}"
            
            # TODO: Implement actual Supabase upload
            # supabase_url = self._upload_to_supabase(processed_image, filename)
            
            return supabase_url
            
        except Exception as e:
            print(f"Image upload error for {field_name}: {e}")
            return None
    
    def _validate_file(self, uploaded_file):
        """Validate uploaded image file"""
        # Check file size
        if uploaded_file.size > self.max_size:
            raise ValueError(f"File too large. Maximum size is {self.max_size // (1024*1024)}MB")
        
        # Check file format
        try:
            with Image.open(uploaded_file) as img:
                if img.format not in self.allowed_formats:
                    raise ValueError(f"Unsupported format. Allowed: {', '.join(self.allowed_formats)}")
                return True
        except Exception:
            raise ValueError("Invalid image file")
    
    def _process_image(self, uploaded_file):
        """Process and optimize image"""
        with Image.open(uploaded_file) as img:
            # Convert to RGB if necessary
            if img.mode in ('RGBA', 'LA', 'P'):
                # Create white background for transparency
                background = Image.new('RGB', img.size, (255, 255, 255))
                if img.mode == 'P':
                    img = img.convert('RGBA')
                background.paste(img, mask=img.split()[-1] if img.mode == 'RGBA' else None)
                img = background
            elif img.mode != 'RGB':
                img = img.convert('RGB')
            
            # Resize if too large
            if img.width > self.max_dimension or img.height > self.max_dimension:
                img.thumbnail((self.max_dimension, self.max_dimension), Image.Resampling.LANCZOS)
            
            # Auto-rotate based on EXIF
            try:
                img = self._auto_rotate(img)
            except Exception:
                pass  # Ignore EXIF errors
            
            return img
    
    def _auto_rotate(self, img):
        """Auto-rotate image based on EXIF orientation"""
        try:
            from PIL.ExifTags import ORIENTATION
            exif = img._getexif()
            if exif is not None:
                orientation = exif.get(0x0112)  # ORIENTATION tag
                if orientation == 3:
                    img = img.rotate(180, expand=True)
                elif orientation == 6:
                    img = img.rotate(270, expand=True)
                elif orientation == 8:
                    img = img.rotate(90, expand=True)
        except Exception:
            pass
        return img
    
    def _generate_filename(self, artwork, field_name, original_name):
        """Generate unique filename for uploaded image"""
        # Extract original extension
        name, ext = os.path.splitext(original_name.lower())
        
        # Map field names to prefixes
        field_prefixes = {
            'main_image_file': 'main',
            'frame1_image_file': 'frame1',
            'frame2_image_file': 'frame2', 
            'frame3_image_file': 'frame3',
            'frame4_image_file': 'frame4',
        }
        
        prefix = field_prefixes.get(field_name, 'image')
        unique_id = str(uuid.uuid4())[:8]
        
        # Use WebP for better compression
        return f"{prefix}-{unique_id}.webp"
    
    def _upload_to_supabase(self, processed_image, filename):
        """
        Upload processed image to Supabase storage
        
        This is a placeholder for actual Supabase integration
        You would implement this using the Supabase client
        """
        # TODO: Implement Supabase upload
        # Example implementation:
        # 
        # from utils.supabase_client import supabase_storage
        # 
        # # Convert PIL Image to bytes
        # import io
        # img_bytes = io.BytesIO()
        # processed_image.save(img_bytes, format='WEBP', quality=90)
        # img_bytes.seek(0)
        # 
        # # Upload to Supabase
        # result = supabase_storage.upload_file(
        #     bucket='artwork-images',
        #     path=filename,
        #     file_data=img_bytes.getvalue(),
        #     content_type='image/webp'
        # )
        # 
        # if result['success']:
        #     return f"supabase://{filename}"
        # else:
        #     raise Exception(f"Upload failed: {result['error']}")
        
        # For now, return placeholder URL
        return f"supabase://artwork-images/{filename}"


class ArtworkCacheService:
    """Service for handling artwork URL caching and signed URL generation"""
    
    def __init__(self):
        self.default_expires_in = 3600
        self.cache_buffer_minutes = {
            'featured': 2,
            'regular': 5
        }
        self.memory_cache_timeout = {
            'featured': 300,  # 5 minutes
            'regular': 180    # 3 minutes
        }
    
    def get_signed_url(self, artwork, expires_in=None):
        """Get signed URL with multi-tier caching for sub-second performance"""
        if expires_in is None:
            expires_in = self.default_expires_in
            
        if not artwork.main_image_url:
            return None
            
        # If not a Supabase URL, return as-is
        if not artwork.main_image_url.startswith('supabase://'):
            return artwork.main_image_url
            
        from django.utils import timezone
        from django.core.cache import cache
        from utils.supabase_client import supabase_storage
        now = timezone.now()
        
        # Tier 1: Memory cache for hot URLs (fastest - sub-10ms)
        memory_cache_key = f"artwork_url_{artwork.id}_{artwork.is_featured}"
        cached_url = cache.get(memory_cache_key)
        if cached_url:
            return cached_url
        
        # Tier 2: Database cache with smart buffers
        cache_type = 'featured' if artwork.is_featured else 'regular'
        cache_buffer = self.cache_buffer_minutes[cache_type]
        
        if (artwork._cached_image_url and artwork._url_cache_expires and 
            now < (artwork._url_cache_expires - timezone.timedelta(minutes=cache_buffer))):
            # Cache in memory for next request and return
            memory_timeout = self.memory_cache_timeout[cache_type]
            cache.set(memory_cache_key, artwork._cached_image_url, memory_timeout)
            return artwork._cached_image_url
        
        # Cache expired, invalid, or missing - generate fresh URL
        try:
            file_path = artwork.main_image_url.replace('supabase://', '')
            
            # Use unique expiry time to ensure URL uniqueness
            unique_expires_in = supabase_storage.generate_unique_expiry(expires_in)
            signed_url_response = supabase_storage.client.storage.from_(supabase_storage.bucket).create_signed_url(
                file_path, 
                unique_expires_in
            )
            
            if signed_url_response and 'signedURL' in signed_url_response:
                cached_url = signed_url_response['signedURL']
                
                # Update artwork cache fields
                self._update_artwork_cache(artwork, cached_url, now)
                
                # Cache in memory for immediate performance boost
                memory_timeout = self.memory_cache_timeout[cache_type]
                cache.set(memory_cache_key, cached_url, memory_timeout)
                
                return cached_url
                
        except Exception as e:
            return self._handle_url_generation_error(artwork, e)
        
        # Final fallback: return original URL
        return artwork.main_image_url
    
    def get_frame_signed_url(self, artwork, frame_num):
        """Get frame URL with multi-tier caching"""
        frame_url = getattr(artwork, f'frame{frame_num}_image_url', '')
        if not frame_url:
            return None
            
        # If not a Supabase URL, return as-is
        if not frame_url.startswith('supabase://'):
            return frame_url
            
        from django.utils import timezone
        from django.core.cache import cache
        from utils.supabase_client import supabase_storage
        now = timezone.now()
        cache_key = f'frame{frame_num}'
        
        # Tier 1: Memory cache for hot frame URLs
        memory_cache_key = f"frame_url_{artwork.id}_{frame_num}_{artwork.is_featured}"
        cached_frame_url = cache.get(memory_cache_key)
        if cached_frame_url:
            return cached_frame_url
        
        # Tier 2: Database cache with smart buffers
        cache_type = 'featured' if artwork.is_featured else 'regular'
        cache_buffer = self.cache_buffer_minutes[cache_type] * 2  # Frames get double buffer
        
        if (artwork._cached_frame_urls and cache_key in artwork._cached_frame_urls and 
            artwork._url_cache_expires and now < (artwork._url_cache_expires - timezone.timedelta(minutes=cache_buffer))):
            frame_url_cached = artwork._cached_frame_urls[cache_key]
            # Cache in memory and return
            frame_cache_timeout = self.memory_cache_timeout[cache_type] // 2  # Half timeout for frames
            cache.set(memory_cache_key, frame_url_cached, frame_cache_timeout)
            return frame_url_cached
        
        # Generate fresh frame URL
        try:
            file_path = frame_url.replace('supabase://', '')
            
            unique_expires_in = supabase_storage.generate_unique_expiry(3600)
            signed_url_response = supabase_storage.client.storage.from_(supabase_storage.bucket).create_signed_url(
                file_path, 
                unique_expires_in
            )
            
            if signed_url_response and 'signedURL' in signed_url_response:
                cached_url = signed_url_response['signedURL']
                
                # Update database cache
                self._update_frame_cache(artwork, cache_key, cached_url, now)
                
                # Cache in memory
                frame_cache_timeout = self.memory_cache_timeout[cache_type] // 2
                cache.set(memory_cache_key, cached_url, frame_cache_timeout)
                
                return cached_url
                
        except Exception as e:
            return self._handle_frame_url_error(artwork, frame_url, cache_key, e)
        
        return None
    
    def _update_artwork_cache(self, artwork, cached_url, now):
        """Update artwork cache fields"""
        artwork._cached_image_url = cached_url
        # Cache for safe buffer before token expiry (50 minutes for 60-minute tokens)
        artwork._url_cache_expires = now + timezone.timedelta(minutes=50)
        artwork.last_accessed = now
        
        # Save cache to database (ignore failures)
        try:
            artwork.save(update_fields=['_cached_image_url', '_url_cache_expires', 'last_accessed'])
        except Exception:
            pass  # Continue if save fails - URL is still valid
    
    def _update_frame_cache(self, artwork, cache_key, cached_url, now):
        """Update frame cache fields"""
        if not artwork._cached_frame_urls:
            artwork._cached_frame_urls = {}
        artwork._cached_frame_urls[cache_key] = cached_url
        
        artwork._url_cache_expires = now + timezone.timedelta(minutes=50)
        artwork.last_accessed = now
        
        # Save cache to database (ignore failures)
        try:
            artwork.save(update_fields=['_cached_frame_urls', '_url_cache_expires', 'last_accessed'])
        except Exception:
            pass
    
    def _handle_url_generation_error(self, artwork, error):
        """Handle URL generation errors with graceful degradation"""
        print(f"Supabase URL generation failed for {artwork.main_image_url}: {error}")
        
        # Fallback 1: Serve stale cached URL if available
        if artwork._cached_image_url:
            print(f"Serving stale cached URL for {artwork.main_image_url} due to generation failure")
            return artwork._cached_image_url
        
        # Fallback 2: Try with standard expiry
        try:
            from utils.supabase_client import supabase_storage
            file_path = artwork.main_image_url.replace('supabase://', '')
            signed_url_response = supabase_storage.client.storage.from_(supabase_storage.bucket).create_signed_url(
                file_path, 
                self.default_expires_in
            )
            
            if signed_url_response and 'signedURL' in signed_url_response:
                return signed_url_response['signedURL']
                
        except Exception:
            # Fallback 3: Still serve stale URL if available
            if artwork._cached_image_url:
                print(f"Serving stale cached URL as final fallback for {artwork.main_image_url}")
                return artwork._cached_image_url
        
        return artwork.main_image_url
    
    def _handle_frame_url_error(self, artwork, frame_url, cache_key, error):
        """Handle frame URL generation errors"""
        print(f"Frame URL generation failed for {frame_url}: {error}")
        
        # Fallback 1: Serve stale cached frame URL if available
        if artwork._cached_frame_urls and cache_key in artwork._cached_frame_urls:
            print(f"Serving stale cached frame URL for {frame_url}")
            return artwork._cached_frame_urls[cache_key]
        
        # Fallback 2: Try with standard expiry
        try:
            from utils.supabase_client import supabase_storage
            file_path = frame_url.replace('supabase://', '')
            signed_url_response = supabase_storage.client.storage.from_(supabase_storage.bucket).create_signed_url(
                file_path, 
                3600
            )
            
            if signed_url_response and 'signedURL' in signed_url_response:
                return signed_url_response['signedURL']
                
        except Exception:
            # Fallback 3: Still serve stale frame URL if available
            if artwork._cached_frame_urls and cache_key in artwork._cached_frame_urls:
                return artwork._cached_frame_urls[cache_key]
        
        return None


class ArtworkTransformationService:
    """Service for handling image transformations and size variations"""
    
    def __init__(self):
        self.size_configs = {
            'thumbnail': {'width': 300, 'height': 300, 'quality': 70, 'format': 'webp'},
            'small': {'width': 500, 'height': 500, 'quality': 75, 'format': 'webp'},
            'medium': {'width': 600, 'height': 600, 'quality': 80, 'format': 'webp'},
            'large': {'width': 1000, 'height': 1000, 'quality': 85, 'format': 'webp'},
            'gallery': {'width': 800, 'height': 600, 'quality': 80, 'format': 'webp'},
            'detail': {'width': 1600, 'height': 1200, 'quality': 95, 'format': 'origin'},
            'social': {'width': 1200, 'height': 630, 'quality': 85, 'format': 'webp'},
        }
    
    def get_transformed_image_url(self, artwork, size='gallery', expires_in=86400):
        """Get transformed image URL with optimized sizing"""
        if not artwork.main_image_url:
            return None
            
        try:
            from utils.supabase_client import supabase_storage
            
            # Handle private bucket URLs (supabase://)
            if artwork.main_image_url.startswith('supabase://'):
                file_path = artwork.main_image_url.replace('supabase://', '')
                config = self.size_configs.get(size, self.size_configs['gallery'])
                
                return supabase_storage.get_transformed_url(
                    file_path, 
                    expires_in=expires_in,
                    **config
                )
            
            # Handle legacy public URLs
            elif 'supabase.co/storage' in artwork.main_image_url:
                file_path = artwork.main_image_url.split('/public/artwork-images/')[-1]
                config = self.size_configs.get(size, self.size_configs['gallery'])
                
                return supabase_storage.get_transformed_url(
                    file_path, 
                    expires_in=expires_in,
                    **config
                )
            
        except Exception as e:
            print(f"Image URL generation error: {e}")
        
        # Return original URL if not Supabase or transformation failed
        return artwork.main_image_url
    
    def get_transformed_frame_url(self, artwork, frame_num, size='gallery', expires_in=86400):
        """Get transformed frame image URL"""
        frame_url = getattr(artwork, f'frame{frame_num}_image_url', '')
        if not frame_url:
            return None
            
        try:
            from utils.supabase_client import supabase_storage
            
            # Handle private bucket URLs (supabase://)
            if frame_url.startswith('supabase://'):
                file_path = frame_url.replace('supabase://', '')
                config = self.size_configs.get(size, self.size_configs['gallery'])
                
                return supabase_storage.get_transformed_url(
                    file_path, 
                    expires_in=expires_in,
                    **config
                )
            
            # Handle legacy public URLs
            elif 'supabase.co/storage' in frame_url:
                file_path = frame_url.split('/public/artwork-images/')[-1]
                config = self.size_configs.get(size, self.size_configs['gallery'])
                
                return supabase_storage.get_transformed_url(
                    file_path, 
                    expires_in=expires_in,
                    **config
                )
            
        except Exception as e:
            print(f"Frame image URL generation error: {e}")
        
        return frame_url


class ArtworkBusinessService:
    """Service for artwork business logic and calculations"""
    
    def calculate_dimensions_display(self, artwork):
        """Calculate formatted dimensions display"""
        return f"{artwork.dimensions_width}\" × {artwork.dimensions_height}\""
    
    def calculate_aspect_ratio(self, artwork):
        """Calculate aspect ratio for responsive layouts"""
        if artwork.dimensions_width and artwork.dimensions_height:
            return float(artwork.dimensions_width) / float(artwork.dimensions_height)
        return 1.0
    
    def get_price_display(self, artwork):
        """Get formatted price display"""
        if artwork.original_price:
            return f"${artwork.original_price:,.0f}"
        return "Price on request"
    
    def is_original_available(self, artwork):
        """Check if original artwork is available for purchase"""
        return artwork.type == 'original' and artwork.original_price is not None and artwork.original_available
    
    def are_prints_available(self, artwork):
        """Check if prints are available for this artwork"""
        return artwork.print_options.filter(is_available=True).exists() or bool(artwork.lumaprints_product_id)
    
    def is_available(self, artwork):
        """Check if artwork is available (original or prints)"""
        return self.is_original_available(artwork) or self.are_prints_available(artwork)
    
    def get_all_image_urls(self, artwork):
        """Get all artwork image URLs"""
        images = []
        if artwork.main_image_url:
            images.append(artwork.main_image_url)
        for i in range(1, 5):
            frame_url = getattr(artwork, f'frame{i}_image_url', '')
            if frame_url:
                images.append(frame_url)
        return images
    
    def get_frame_images(self, artwork):
        """Get just the frame image URLs"""
        frames = []
        for i in range(1, 5):
            frame_url = getattr(artwork, f'frame{i}_image_url', '')
            if frame_url:
                frames.append(frame_url)
        return frames
    
    def get_dimensions_dict(self, artwork):
        """Return dimensions as dict for template access"""
        return {
            'width': float(artwork.dimensions_width),
            'height': float(artwork.dimensions_height),
            'unit': 'inches'
        }


class ArtworkLumaPrintsService:
    """Service for LumaPrints integration"""
    
    def sync_with_lumaprints(self, artwork, action):
        """Handle LumaPrints synchronization in background thread"""
        try:
            import threading
            
            def sync_operation():
                """Background thread to sync with LumaPrints"""
                try:
                    from orders.luma_prints_api import (
                        create_luma_prints_product, 
                        update_luma_prints_product, 
                        delete_luma_prints_product
                    )
                    
                    if action == 'create':
                        result = create_luma_prints_product(artwork)
                        self._log_sync_result(artwork, action, result)
                    
                    elif action == 'update':
                        result = update_luma_prints_product(artwork)
                        self._log_sync_result(artwork, action, result)
                    
                    elif action == 'delete':
                        result = delete_luma_prints_product(artwork)
                        self._log_sync_result(artwork, action, result)
                        
                except Exception as e:
                    self._log_sync_error(artwork, action, e)
            
            # Start background sync thread
            thread = threading.Thread(target=sync_operation, daemon=True)
            thread.start()
            
        except Exception:
            # Don't fail the main operation if sync fails
            pass
    
    def handle_type_change(self, artwork, action, old_instance):
        """Handle LumaPrints operations when artwork type changes"""
        try:
            import threading
            
            def type_change_operation():
                """Background thread to handle type change"""
                try:
                    from orders.luma_prints_api import delete_luma_prints_product
                    
                    if action == 'delete_product':
                        result = delete_luma_prints_product(old_instance)
                        if result['status'] == 'success':
                            print(f"✓ Deleted LumaPrints product for '{old_instance.title}' (type changed to {artwork.type})")
                        else:
                            print(f"⚠ Failed to delete LumaPrints product for '{old_instance.title}': {result.get('message')}")
                            
                except Exception as e:
                    print(f"⚠ LumaPrints type change error for '{old_instance.title}': {str(e)}")
            
            # Start background operation thread
            thread = threading.Thread(target=type_change_operation, daemon=True)
            thread.start()
            
        except Exception:
            # Don't fail the main operation if sync fails
            pass
    
    def _log_sync_result(self, artwork, action, result):
        """Log sync operation result"""
        if result['status'] == 'success':
            print(f"✓ {action.title()} LumaPrints product for '{artwork.title}' - ID: {result.get('product_id')}")
        else:
            print(f"⚠ Failed to {action} LumaPrints product for '{artwork.title}': {result.get('message')}")
    
    def _log_sync_error(self, artwork, action, error):
        """Log sync operation error"""
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"LumaPrints sync error for artwork '{artwork.title}' (ID: {artwork.id}): {str(error)}")


# Global service instances
artwork_image_service = ArtworkImageService()
artwork_cache_service = ArtworkCacheService()
artwork_transformation_service = ArtworkTransformationService()
artwork_business_service = ArtworkBusinessService()
artwork_lumaprints_service = ArtworkLumaPrintsService()