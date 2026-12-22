import logging
import uuid

import requests
from django.conf import settings

logger = logging.getLogger(__name__)


class PlayMobileError(Exception):
    pass


def send_sms(recipient: str, text: str) -> str:
    login = settings.PLAYMOBILE_LOGIN
    password = settings.PLAYMOBILE_PASSWORD
    if not login or not password:
        raise PlayMobileError('Playmobile credentials are not configured.')

    message_id = f'qasrgo-{uuid.uuid4().hex[:24]}'
    payload = {
        'messages': [{
            'recipient': recipient,
            'message-id': message_id,
            'sms': {
                'originator': settings.PLAYMOBILE_ORIGINATOR,
                'content': {'text': text},
            },
        }],
    }
    try:
        response = requests.post(
            settings.PLAYMOBILE_URL,
            json=payload,
            auth=(login, password),
            timeout=settings.PLAYMOBILE_TIMEOUT,
        )
        response.raise_for_status()
    except requests.RequestException as exc:
        logger.exception('Playmobile request failed')
        raise PlayMobileError('Could not send SMS.') from exc

    return message_id
