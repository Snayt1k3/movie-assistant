from typing import Annotated

from deps import AccountServiceDep, AuthServiceDep, CurrentUser, RequestLimitsDep
from exceptions import AuthError, EmailTakenError, InvalidEmailTokenError, WrongPasswordError
from fastapi import APIRouter, BackgroundTasks, Header, HTTPException, status
from schemas.auth import (
    ChangePasswordIn,
    ForgotPasswordIn,
    LoginIn,
    RefreshIn,
    RegisterIn,
    ResetPasswordIn,
    TokenPair,
    VerifyEmailIn,
)
from utils.http import unauthorized

router = APIRouter(prefix="/auth", tags=["auth"])

UserAgent = Annotated[str | None, Header()]


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(
    body: RegisterIn,
    auth: AuthServiceDep,
    account: AccountServiceDep,
    limits: RequestLimitsDep,
    background: BackgroundTasks,
    user_agent: UserAgent = None,
) -> TokenPair:
    await limits.register()
    try:
        tokens = await auth.register(body.email, body.password, body.display_name, user_agent)
    except EmailTakenError as e:
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered") from e
    background.add_task(account.send_verification, body.email)
    return tokens


@router.post("/login")
async def login(
    body: LoginIn, auth: AuthServiceDep, limits: RequestLimitsDep, user_agent: UserAgent = None
) -> TokenPair:
    await limits.login(body.email)
    try:
        return await auth.login(body.email, body.password, user_agent)
    except AuthError as e:
        raise unauthorized("Invalid email or password") from e


@router.post("/refresh")
async def refresh(body: RefreshIn, auth: AuthServiceDep, user_agent: UserAgent = None) -> TokenPair:
    try:
        return await auth.refresh(body.refresh_token, user_agent)
    except AuthError as e:
        raise unauthorized("Invalid refresh token") from e


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(body: RefreshIn, auth: AuthServiceDep) -> None:
    await auth.logout(body.refresh_token)


@router.post("/password/forgot", status_code=status.HTTP_204_NO_CONTENT)
async def forgot_password(
    body: ForgotPasswordIn,
    account: AccountServiceDep,
    limits: RequestLimitsDep,
    background: BackgroundTasks,
) -> None:
    """Прислать ссылку для сброса пароля. Ответ одинаковый, есть такой адрес или нет."""
    await limits.forgot_password(body.email)
    background.add_task(account.send_password_reset, body.email)


@router.post("/password/reset")
async def reset_password(
    body: ResetPasswordIn, account: AccountServiceDep, user_agent: UserAgent = None
) -> TokenPair:
    """Задать новый пароль по ссылке из письма. Все прежние сессии завершаются."""
    try:
        return await account.reset_password(body.token, body.password, user_agent)
    except InvalidEmailTokenError as e:
        raise _invalid_link() from e


@router.post("/password/change")
async def change_password(
    body: ChangePasswordIn,
    user: CurrentUser,
    account: AccountServiceDep,
    limits: RequestLimitsDep,
    user_agent: UserAgent = None,
) -> TokenPair:
    """Сменить пароль, зная текущий. Остальные сессии завершаются, эта получает новые токены."""
    await limits.change_password(user.id)
    try:
        return await account.change_password(
            user, body.current_password, body.new_password, user_agent
        )
    except WrongPasswordError as e:
        # не 401: токен в порядке, входить заново не нужно
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Wrong password") from e


@router.post("/email/verify", status_code=status.HTTP_204_NO_CONTENT)
async def verify_email(body: VerifyEmailIn, account: AccountServiceDep) -> None:
    """Подтвердить почту по ссылке из письма. Входить для этого не нужно."""
    try:
        await account.verify_email(body.token)
    except InvalidEmailTokenError as e:
        raise _invalid_link() from e


@router.post("/email/resend", status_code=status.HTTP_204_NO_CONTENT)
async def resend_verification(
    user: CurrentUser,
    account: AccountServiceDep,
    limits: RequestLimitsDep,
    background: BackgroundTasks,
) -> None:
    """Прислать письмо для подтверждения почты ещё раз."""
    if user.email_verified_at is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Nothing to verify")
    await limits.resend_verification(user.id)
    background.add_task(account.send_verification, user.email)


def _invalid_link() -> HTTPException:
    return HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid or expired link")
