from exceptions.auth import AuthError, EmailTakenError, InvalidAccessTokenError
from exceptions.library import NoEpisodeError, NotInLibraryError
from exceptions.titles import TitleNotFoundError
from exceptions.users import (
    CannotFollowSelfError,
    ProfileHiddenError,
    UsernameTakenError,
    UserNotFoundError,
)

__all__ = [
    "AuthError",
    "CannotFollowSelfError",
    "EmailTakenError",
    "InvalidAccessTokenError",
    "NoEpisodeError",
    "NotInLibraryError",
    "ProfileHiddenError",
    "TitleNotFoundError",
    "UserNotFoundError",
    "UsernameTakenError",
]
