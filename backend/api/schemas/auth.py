from typing import Annotated

from pydantic import BaseModel, EmailStr, Field

# правила для нового пароля
NewPassword = Annotated[str, Field(min_length=8, max_length=128)]
# токен из ссылки в письме
EmailToken = Annotated[str, Field(min_length=1, max_length=128)]


class RegisterIn(BaseModel):
    email: EmailStr
    password: NewPassword
    display_name: str = Field(min_length=1, max_length=64)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class RefreshIn(BaseModel):
    refresh_token: str


class ForgotPasswordIn(BaseModel):
    email: EmailStr


class ResetPasswordIn(BaseModel):
    token: EmailToken
    password: NewPassword


class ChangePasswordIn(BaseModel):
    current_password: str = Field(max_length=128)
    new_password: NewPassword


class VerifyEmailIn(BaseModel):
    token: EmailToken


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
