from exceptions.auth import (
    AuthError,
    EmailTakenError,
    InvalidAccessTokenError,
    InvalidEmailTokenError,
    WrongPasswordError,
)
from exceptions.library import NoEpisodeError, NotInLibraryError
from exceptions.limits import TooManyRequestsError
from exceptions.reviews import ReviewNotFoundError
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
    "InvalidEmailTokenError",
    "NoEpisodeError",
    "NotInLibraryError",
    "ProfileHiddenError",
    "ReviewNotFoundError",
    "TitleNotFoundError",
    "TooManyRequestsError",
    "UserNotFoundError",
    "UsernameTakenError",
    "WrongPasswordError",
]
