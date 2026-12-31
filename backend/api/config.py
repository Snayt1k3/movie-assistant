import datetime
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    jwt_secret: str
    jwt_algorithm: str = "HS256"
    access_token_ttl: datetime.timedelta = datetime.timedelta(minutes=15)
    refresh_token_ttl: datetime.timedelta = datetime.timedelta(days=30)
    # адрес сайта для ссылок в письмах
    app_url: str = "http://localhost:5173"
    verify_email_ttl: datetime.timedelta = datetime.timedelta(days=2)
    reset_password_ttl: datetime.timedelta = datetime.timedelta(hours=1)

    # без smtp_host письма не отправляются
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_security: Literal["starttls", "ssl", "none"] = "starttls"
    mail_from: str = "Сеанс <noreply@localhost>"


settings = Settings()
