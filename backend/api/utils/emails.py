import datetime
from dataclasses import dataclass

# В письмах нет имени пользователя: его вписывает тот, кто регистрируется, и через форму
# регистрации можно было бы рассылать свой текст на чужие адреса

VERIFICATION_SUBJECT = "Подтвердите почту — Сеанс"
VERIFICATION_TEXT = """\
Здравствуйте!

Этот адрес указали при регистрации в «Сеансе». Подтвердите его по ссылке:

{link}

Ссылка действует {hours} ч. Если регистрировались не вы, ничего делать не нужно.
"""

PASSWORD_RESET_SUBJECT = "Новый пароль — Сеанс"
PASSWORD_RESET_TEXT = """\
Здравствуйте!

Чтобы задать новый пароль в «Сеансе», откройте ссылку:

{link}

Ссылка действует {hours} ч и сработает один раз. Если вы не просили сменить пароль, ничего \
делать не нужно: старый продолжит работать.
"""


@dataclass(frozen=True, slots=True)
class Email:
    subject: str
    text: str


def verification_email(link: str, ttl: datetime.timedelta) -> Email:
    return Email(VERIFICATION_SUBJECT, VERIFICATION_TEXT.format(link=link, hours=_hours(ttl)))


def password_reset_email(link: str, ttl: datetime.timedelta) -> Email:
    return Email(PASSWORD_RESET_SUBJECT, PASSWORD_RESET_TEXT.format(link=link, hours=_hours(ttl)))


def _hours(ttl: datetime.timedelta) -> int:
    return int(ttl.total_seconds() // 3600)
