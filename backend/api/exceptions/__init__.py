from exceptions.auth import (
    AuthError,
    EmailTakenError,
    InvalidAccessTokenError,
    InvalidEmailTokenError,
    WrongPasswordError,
)
from exceptions.library import (
    EpisodeNotAiredError,
    EpisodeNotFoundError,
    NoEpisodeError,
    NotInLibraryError,
)
from exceptions.limits import TooManyRequestsError
from exceptions.reviews import CommentForbiddenError, CommentNotFoundError, ReviewNotFoundError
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
    "CommentForbiddenError",
    "CommentNotFoundError",
    "EmailTakenError",
    "EpisodeNotAiredError",
    "EpisodeNotFoundError",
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
