# New App Structure - Aiza's Fine Art

## Overview
The codebase has been completely reorganized from a flat structure to a proper Django app organization following modern best practices.

## New App Structure

```
apps/
├── __init__.py
├── gallery/           # (formerly 'artwork')
│   ├── models.py      # Artwork, Category, Tag, Series, PrintOption
│   ├── views.py       # Gallery views and artwork management  
│   ├── services.py    # Business logic services (NEW)
│   ├── forms.py       # Artwork forms
│   ├── admin.py       # Admin interfaces
│   ├── urls.py        # Gallery URLs
│   ├── apps.py        # GalleryConfig
│   └── management/    # Management commands
│       └── commands/
│
├── shop/              # (formerly 'orders')
│   ├── models.py      # Order, Cart, CartItem, OrderItem
│   ├── views.py       # Shop and checkout views
│   ├── api_views.py   # Shop API endpoints
│   ├── checkout_views.py # Checkout process
│   ├── luma_prints_api.py # LumaPrints integration
│   ├── stripe_service.py  # Stripe payment processing
│   ├── apps.py        # ShopConfig
│   └── urls.py        # Shop URLs
│
├── users/             # (formerly 'userprofiles')
│   ├── models.py      # UserProfile, UserWishlist, UserNotification
│   ├── views.py       # User profile views
│   ├── profile_views.py # Profile management
│   ├── forms.py       # User forms
│   ├── apps.py        # UsersConfig
│   └── urls.py        # User URLs
│
├── blog_app/          # (formerly 'blog')
│   ├── models.py      # BlogPost, BlogSubscriber
│   ├── views.py       # Blog views
│   ├── forms.py       # Blog forms
│   ├── apps.py        # BlogConfig
│   └── urls.py        # Blog URLs
│
├── core/              # (formerly 'api')
│   ├── models.py      # Core models
│   ├── views.py       # Main REST API views
│   ├── serializers.py # DRF serializers
│   ├── apps.py        # CoreConfig
│   └── urls.py        # API URLs
│
└── payments/          # (NEW - ready for future expansion)
    ├── models.py      # Payment models (placeholder)
    ├── views.py       # Payment views (placeholder)
    ├── apps.py        # PaymentsConfig
    └── urls.py        # Payment URLs (placeholder)
```

## App Configuration

Each app now has proper configuration in `settings.py`:

```python
LOCAL_APPS = [
    'apps.gallery',     # Gallery & Artwork Management
    'apps.users',       # User Profiles & Authentication  
    'apps.shop',        # Shop & Orders
    'apps.blog_app',    # Blog & Content
    'apps.core',        # Core API & Services
    'apps.payments',    # Payment Processing
]
```

## Service Layer Architecture (NEW)

The `apps.gallery.services` module now contains extracted business logic:

- **ArtworkCacheService**: Multi-tier caching for signed URLs
- **ArtworkTransformationService**: Image transformation and optimization
- **ArtworkBusinessService**: Business logic (pricing, availability, dimensions)
- **ArtworkLumaPrintsService**: Third-party integration handling
- **ArtworkImageService**: Image upload and processing

## URL Namespacing

URLs are now properly namespaced:

```python
urlpatterns = [
    path('art/', include('apps.gallery.urls', namespace='gallery')),
    path('blog/', include('apps.blog_app.urls', namespace='blog')),
    path('orders/', include('apps.shop.urls', namespace='shop')),
    path('users/', include('apps.users.urls', namespace='users')),
    path('api/', include('apps.core.urls', namespace='api')),
]
```

## Model Relationships

Foreign key relationships have been updated to use app labels:

```python
# Before
artwork = models.ForeignKey('artwork.Artwork', ...)

# After  
artwork = models.ForeignKey('gallery.Artwork', ...)
```

## Import Updates

All imports have been updated to use the new structure:

```python
# Before
from artwork.models import Artwork
from orders.models import Order
from userprofiles.models import UserProfile

# After
from apps.gallery.models import Artwork
from apps.shop.models import Order
from apps.users.models import UserProfile
```

## Benefits of New Structure

1. **Clear Separation of Concerns**: Each app has a specific responsibility
2. **Scalability**: Easy to add new apps or features
3. **Maintainability**: Logic is properly organized and modularized
4. **Service Architecture**: Business logic extracted from fat models
5. **Modern Django Practices**: Follows current Django best practices
6. **API-First Design**: REST API endpoints properly organized

## Migration Notes

- All existing functionality is preserved
- Database models remain the same (no migrations needed for reorganization)
- Old import paths in templates may need updating as development continues
- React components have been updated to use new API endpoints

## Next Steps

1. **Templates**: Update any remaining template imports
2. **Tests**: Update test imports to new structure  
3. **Documentation**: Update API documentation
4. **Payments**: Implement payment processing in dedicated app
5. **Services**: Continue extracting business logic to services

This reorganization provides a solid foundation for future development and scaling.