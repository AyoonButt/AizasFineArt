#!/usr/bin/env python3
"""
Automatic Image URL Cache Refresh Service
Continuously refreshes image URLs before expiry to maintain sub-3s performance
"""

import time
import threading
from datetime import datetime, timedelta
from django.utils import timezone
from django.db import transaction
from django.core.management import call_command
from artwork.models import Artwork
import logging

logger = logging.getLogger(__name__)

class ImageCacheRefreshService:
    """Background service to refresh image URLs before expiry"""
    
    def __init__(self):
        self.running = False
        self.thread = None
        self.refresh_interval = 600   # 10 minutes (reduced from 30)
        self.expiry_buffer = 900      # Refresh 15 minutes before expiry (reduced from 1 hour)
        self.max_retries = 3
        self.retry_delay = 5          # Initial retry delay in seconds
    
    def start(self):
        """Start the background refresh service"""
        if self.running:
            logger.warning("Cache refresh service already running")
            return
        
        self.running = True
        self.thread = threading.Thread(target=self._refresh_loop, daemon=True)
        self.thread.start()
        logger.info("🚀 Image cache refresh service started")
    
    def stop(self):
        """Stop the background refresh service"""
        self.running = False
        if self.thread:
            self.thread.join(timeout=5)
        logger.info("🛑 Image cache refresh service stopped")
    
    def _refresh_loop(self):
        """Main refresh loop - runs continuously"""
        while self.running:
            try:
                self._refresh_expiring_urls()
                time.sleep(self.refresh_interval)
            except Exception as e:
                logger.error(f"Cache refresh error: {e}")
                # Exponential backoff for errors
                retry_delay = min(300, self.retry_delay * 2)  # Max 5 minutes
                time.sleep(retry_delay)
    
    def _refresh_expiring_urls(self):
        """Refresh URLs with priority-based intervals"""
        now = timezone.now()
        
        # Priority 1: Featured artworks (refresh every 5 minutes)
        featured_threshold = now + timedelta(minutes=55)  # 55 minutes = 60min - 5min
        featured_expiring = Artwork.objects.filter(
            is_active=True,
            is_featured=True,
            _url_cache_expires__lte=featured_threshold,
            _url_cache_expires__isnull=False
        ).select_related('category')
        
        # Priority 2: Recently accessed artworks (refresh every 10 minutes)
        recent_threshold = now + timedelta(minutes=50)  # 50 minutes = 60min - 10min
        recent_access_time = now - timedelta(hours=24)  # Accessed within last 24 hours
        recently_accessed = Artwork.objects.filter(
            is_active=True,
            is_featured=False,
            last_accessed__gte=recent_access_time,
            _url_cache_expires__lte=recent_threshold,
            _url_cache_expires__isnull=False
        ).select_related('category')
        
        # Priority 3: Regular artworks (refresh every 20 minutes) 
        regular_threshold = now + timedelta(minutes=40)  # 40 minutes = 60min - 20min
        regular_expiring = Artwork.objects.filter(
            is_active=True,
            is_featured=False,
            _url_cache_expires__lte=regular_threshold,
            _url_cache_expires__isnull=False
        ).exclude(
            last_accessed__gte=recent_access_time
        ).select_related('category')
        
        total_count = featured_expiring.count() + recently_accessed.count() + regular_expiring.count()
        
        if total_count == 0:
            logger.info("✅ All image URLs are fresh")
            return
        
        logger.info(f"🔄 Refreshing URLs: {featured_expiring.count()} featured, {recently_accessed.count()} recent, {regular_expiring.count()} regular")
        
        # Refresh in priority order
        if featured_expiring.exists():
            logger.info("🌟 Refreshing featured artworks")
            self._refresh_main_urls(featured_expiring)
        
        if recently_accessed.exists():
            logger.info("🔥 Refreshing recently accessed artworks")
            self._refresh_main_urls(recently_accessed)
        
        if regular_expiring.exists():
            logger.info("📚 Refreshing regular artworks")
            self._refresh_main_urls(regular_expiring)
        
        logger.info("✅ Priority-based URL refresh cycle completed")
    
    def _refresh_main_urls(self, artworks):
        """Refresh main image URLs for artworks with batch database updates"""
        from django.utils import timezone
        
        # Process artworks in batches for memory efficiency
        batch_size = 50
        total_count = artworks.count()
        success_count = 0
        failed_artworks = []
        
        for i in range(0, total_count, batch_size):
            batch = artworks[i:i + batch_size]
            batch_updates = []
            
            for artwork in batch:
                if self._generate_fresh_urls(artwork):
                    batch_updates.append(artwork)
                    success_count += 1
                    if success_count <= 5:  # Log first 5 for monitoring
                        logger.info(f"🔄 Refreshed: {artwork.title}")
                else:
                    failed_artworks.append(artwork.title)
            
            # Bulk update the batch
            if batch_updates:
                try:
                    with transaction.atomic():
                        Artwork.objects.bulk_update(
                            batch_updates,
                            ['_cached_image_url', '_url_cache_expires', '_cached_frame_urls'],
                            batch_size=batch_size
                        )
                except Exception as e:
                    logger.error(f"❌ Bulk update failed for batch starting at {i}: {e}")
                    # Fall back to individual saves for this batch
                    for artwork in batch_updates:
                        try:
                            artwork.save(update_fields=['_cached_image_url', '_url_cache_expires', '_cached_frame_urls'])
                        except Exception as save_error:
                            logger.error(f"❌ Individual save failed for {artwork.title}: {save_error}")
        
        if failed_artworks:
            logger.warning(f"❌ Failed to refresh {len(failed_artworks)} artworks: {failed_artworks[:3]}{'...' if len(failed_artworks) > 3 else ''}")
        
        logger.info(f"📊 Main URLs refreshed: {success_count}/{total_count} (using batch updates)")
    
    def _generate_fresh_urls(self, artwork, max_retries=None):
        """Generate fresh URLs for artwork without saving to database"""
        from django.utils import timezone
        from utils.supabase_client import supabase_storage
        
        if max_retries is None:
            max_retries = self.max_retries
            
        for attempt in range(max_retries + 1):
            try:
                # Generate main image URL
                if artwork.main_image_url and artwork.main_image_url.startswith('supabase://'):
                    file_path = artwork.main_image_url.replace('supabase://', '')
                    unique_expires_in = supabase_storage.generate_unique_expiry(3600)
                    response = supabase_storage.client.storage.from_(supabase_storage.bucket).create_signed_url(
                        file_path, unique_expires_in
                    )
                    
                    if response and 'signedURL' in response:
                        # Update artwork object in memory (not saved yet)
                        artwork._cached_image_url = response['signedURL']
                        artwork._url_cache_expires = timezone.now() + timezone.timedelta(minutes=50)
                        
                        # Generate frame URLs for featured artworks
                        if artwork.is_featured:
                            self._generate_frame_urls(artwork)
                        
                        return True
                    
            except Exception as e:
                if attempt == max_retries:
                    logger.error(f"❌ Failed to generate URLs for {artwork.title} after {max_retries + 1} attempts: {e}")
                    return False
                else:
                    # Exponential backoff between retries
                    delay = self.retry_delay * (2 ** attempt)
                    time.sleep(delay)
        
        return False
    
    def _generate_frame_urls(self, artwork):
        """Generate frame URLs and update artwork object in memory"""
        from utils.supabase_client import supabase_storage
        
        if not artwork._cached_frame_urls:
            artwork._cached_frame_urls = {}
            
        for frame_num in range(1, 5):
            frame_url = getattr(artwork, f'frame{frame_num}_image_url', '')
            if frame_url and frame_url.startswith('supabase://'):
                try:
                    file_path = frame_url.replace('supabase://', '')
                    unique_expires_in = supabase_storage.generate_unique_expiry(3600)
                    response = supabase_storage.client.storage.from_(supabase_storage.bucket).create_signed_url(
                        file_path, unique_expires_in
                    )
                    
                    if response and 'signedURL' in response:
                        cache_key = f'frame{frame_num}'
                        artwork._cached_frame_urls[cache_key] = response['signedURL']
                        
                except Exception as e:
                    logger.warning(f"Frame {frame_num} URL generation failed for {artwork.title}: {e}")
    
    def _refresh_frame_urls(self, artworks):
        """Refresh frame URLs for priority artworks (now handled in main refresh)"""
        # Frame URLs are now refreshed as part of _refresh_main_urls for featured artworks
        # This method is kept for compatibility but does minimal work
        featured_count = artworks.filter(is_featured=True).count()
        if featured_count > 0:
            logger.info(f"🖼️  Frame URLs refreshed for {featured_count} featured artworks")
    
    def force_refresh_featured(self):
        """Force refresh all featured artwork URLs using batch updates"""
        logger.info("🚀 Force refreshing featured artwork URLs")
        
        featured_artworks = Artwork.objects.filter(
            is_featured=True, 
            is_active=True
        ).select_related('category')
        
        # Use the same batch refresh logic as main refresh
        self._refresh_main_urls(featured_artworks)
        
        logger.info("🎯 Featured artwork URL refresh completed")

# Global service instance
cache_refresh_service = ImageCacheRefreshService()

def start_cache_refresh_service():
    """Start the global cache refresh service"""
    cache_refresh_service.start()

def stop_cache_refresh_service():
    """Stop the global cache refresh service"""
    cache_refresh_service.stop()

def force_refresh_featured():
    """Force refresh featured artworks for immediate performance"""
    cache_refresh_service.force_refresh_featured()