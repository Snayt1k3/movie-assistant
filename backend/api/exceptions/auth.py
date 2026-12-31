class AuthError(Exception):
    """Не удалось подтвердить личность: неверные данные, токен или подпись."""


class EmailTakenError(Exception):
    pass


class InvalidAccessTokenError(Exception):
    pass


class InvalidEmailTokenError(Exception):
    """Ссылка из письма устарела, уже использована или неверна."""


class WrongPasswordError(Exception):
    pass
