import datetime
import ipaddress
from typing import Annotated

from adapters.rate_limit import Limit, RateLimiter
from fastapi import Depends, Request

from deps.redis import redis

MINUTES_15 = datetime.timedelta(minutes=15)
HOUR = datetime.timedelta(hours=1)

# один человек подбирает пароль к одному аккаунту
LOGIN_IP_EMAIL = Limit("login_ip_email", 10, MINUTES_15)
# один адрес перебирает много аккаунтов
LOGIN_IP = Limit("login_ip", 50, MINUTES_15)
# много адресов подбирают пароль к одному аккаунту. Порог высокий: иначе любой мог бы
# закрыть вход чужому человеку
LOGIN_EMAIL = Limit("login_email", 100, HOUR)
REGISTER_IP = Limit("register_ip", 10, HOUR)
FORGOT_IP = Limit("forgot_ip", 10, HOUR)
FORGOT_EMAIL = Limit("forgot_email", 5, HOUR)
RESEND_USER = Limit("resend_user", 5, HOUR)
CHANGE_PASSWORD_USER = Limit("change_password_user", 10, MINUTES_15)
DELETE_USER = Limit("delete_user", 10, MINUTES_15)
COMMENT_USER = Limit("comment_user", 30, MINUTES_15)


class RequestLimits:
    """Лимиты запросов к входу и аккаунту и на комментарии."""

    def __init__(self, limiter: RateLimiter, ip: str):
        self.limiter = limiter
        self.ip = ip

    async def login(self, email: str) -> None:
        email = email.lower()
        await self.limiter.hit(LOGIN_IP_EMAIL, f"{self.ip}:{email}")
        await self.limiter.hit(LOGIN_IP, self.ip)
        await self.limiter.hit(LOGIN_EMAIL, email)

    async def register(self) -> None:
        await self.limiter.hit(REGISTER_IP, self.ip)

    async def forgot_password(self, email: str) -> None:
        await self.limiter.hit(FORGOT_IP, self.ip)
        await self.limiter.hit(FORGOT_EMAIL, email.lower())

    async def resend_verification(self, user_id: int) -> None:
        await self.limiter.hit(RESEND_USER, str(user_id))

    async def change_password(self, user_id: int) -> None:
        await self.limiter.hit(CHANGE_PASSWORD_USER, str(user_id))

    async def delete_account(self, user_id: int) -> None:
        await self.limiter.hit(DELETE_USER, str(user_id))

    async def comment(self, user_id: int) -> None:
        await self.limiter.hit(COMMENT_USER, str(user_id))


_limiter = RateLimiter(redis)


def get_request_limits(request: Request) -> RequestLimits:
    return RequestLimits(_limiter, client_key(request.client.host if request.client else ""))


def client_key(host: str) -> str:
    """Адрес клиента; у IPv6 — его сеть /64: внутри неё адреса меняют свободно."""
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        return host
    if address.version == 6:
        # IPv4 в записи IPv6 (::ffff:1.2.3.4): общая сеть объединила бы всех
        if address.ipv4_mapped is not None:
            return str(address.ipv4_mapped)
        return str(ipaddress.ip_network((address, 64), strict=False))
    return host


RequestLimitsDep = Annotated[RequestLimits, Depends(get_request_limits)]
