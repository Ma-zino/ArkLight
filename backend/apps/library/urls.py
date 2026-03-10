from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminNovelToggleFeatureView,
    ArcViewSet,
    ChapterCommentListCreateView,
    ChapterViewSet,
    CommentDestroyView,
    FavoriteListView,
    FavoriteToggleView,
    NovelCommentListCreateView,
    NovelViewSet,
    ReviewViewSet,
    TagViewSet,
)

router = DefaultRouter()
router.register(r'tags', TagViewSet, basename='tag')
router.register(r'novels', NovelViewSet, basename='novel')
router.register(r'arcs', ArcViewSet, basename='arc')
router.register(r'chapters', ChapterViewSet, basename='chapter')
router.register(r'reviews', ReviewViewSet, basename='review')

urlpatterns = router.urls + [
    path('novels/<slug:slug>/favorite/', FavoriteToggleView.as_view(), name='novel-favorite'),
    path('novels/<slug:slug>/comments/', NovelCommentListCreateView.as_view(), name='novel-comments'),
    path('novels/<slug:slug>/toggle-feature/', AdminNovelToggleFeatureView.as_view(), name='novel-toggle-feature'),
    path('chapters/<int:pk>/comments/', ChapterCommentListCreateView.as_view(), name='chapter-comments'),
    path('comments/<int:pk>/', CommentDestroyView.as_view(), name='comment-delete'),
    path('favorites/', FavoriteListView.as_view(), name='favorites'),
]
