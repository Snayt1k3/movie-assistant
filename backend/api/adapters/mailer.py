import asyncio
import logging
import smtplib
import ssl
from email.message import EmailMessage

from config import Settings
from utils.emails import Email

logger = logging.getLogger(__name__)

TIMEOUT_SEC = 15


class Mailer:
    """Отправка писем через SMTP."""

    def __init__(self, settings: Settings):
        self.settings = settings

    async def send(self, to: str, email: Email) -> None:
        if not self.settings.smtp_host:
            logger.warning("mail %r is not sent: SMTP_HOST is empty", email.subject)
            return
        message = EmailMessage()
        message["From"] = self.settings.mail_from
        message["To"] = to
        message["Subject"] = email.subject
        message.set_content(email.text)
        # smtplib блокирует поток
        await asyncio.to_thread(self._send, message)

    def _send(self, message: EmailMessage) -> None:
        s = self.settings
        if s.smtp_security == "ssl":
            smtp = smtplib.SMTP_SSL(
                s.smtp_host, s.smtp_port, timeout=TIMEOUT_SEC, context=ssl.create_default_context()
            )
        else:
            smtp = smtplib.SMTP(s.smtp_host, s.smtp_port, timeout=TIMEOUT_SEC)
        with smtp:
            if s.smtp_security == "starttls":
                smtp.starttls(context=ssl.create_default_context())
            if s.smtp_user:
                smtp.login(s.smtp_user, s.smtp_password)
            smtp.send_message(message)
