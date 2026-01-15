from django.apps import AppConfig


class BlogConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'backend.apps.blog_app'
    label = 'blog_app'
    verbose_name = 'Blog & Content'
