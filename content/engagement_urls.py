from django.urls import path

from .engagement_views import ConsultationRequestCreateView, SubscriberCreateView

urlpatterns = [
    path('consultations/', ConsultationRequestCreateView.as_view(), name='consultation-create'),
    path('subscribers/', SubscriberCreateView.as_view(), name='subscriber-create'),
]
