import enum

from sqlalchemy.dialects.postgresql import ENUM


class TitleType(enum.StrEnum):
    movie = "movie"
    show = "show"


class TitleCategory(enum.StrEnum):
    film = "film"
    series = "series"
    anime = "anime"


class TitleStatus(enum.StrEnum):
    announced = "announced"
    ongoing = "ongoing"
    ended = "ended"
    released = "released"
    canceled = "canceled"


# новых серий у таких тайтлов уже не будет
FINISHED_STATUSES = (TitleStatus.ended, TitleStatus.canceled)


class LibraryStatus(enum.StrEnum):
    planned = "planned"
    watching = "watching"
    completed = "completed"
    on_hold = "on_hold"
    dropped = "dropped"


class Visibility(enum.StrEnum):
    public = "public"
    followers = "followers"
    private = "private"


class NotificationKind(enum.StrEnum):
    # вышли серии сериала из «смотрю»
    episode_release = "episode_release"
    # вышла первая серия сезона у сериала из «запланировано»
    season_premiere = "season_premiere"
    # вышел фильм из «запланировано»
    movie_release = "movie_release"


class SubjectType(enum.StrEnum):
    """К чему относится лайк или комментарий."""

    review = "review"
    comment = "comment"


class ActivityType(enum.StrEnum):
    """
    Событие ленты. Хранится сам факт: оценку, статус и рецензию лента берёт текущие.
    """

    # payload: first и last — от какой до какой серии, {season, number, rank}
    watched_episode = "watched_episode"
    completed = "completed"
    rated = "rated"
    # subject_id — рецензия
    reviewed = "reviewed"
    # payload: title_ids; добавленное за один заход — одно событие
    planned = "planned"


class FeedKind(enum.StrEnum):
    """Фильтр ленты: какие события показать."""

    # серии и досмотренное
    watched = "watched"
    # всё, где видна оценка
    rated = "rated"
    reviewed = "reviewed"
    planned = "planned"


def pg_enum(enum_cls: type[enum.StrEnum], name: str) -> ENUM:
    return ENUM(enum_cls, name=name, values_callable=lambda e: [m.value for m in e])


title_type_enum = pg_enum(TitleType, "title_type")
title_category_enum = pg_enum(TitleCategory, "title_category")
title_status_enum = pg_enum(TitleStatus, "title_status")
library_status_enum = pg_enum(LibraryStatus, "library_status")
visibility_enum = pg_enum(Visibility, "visibility")
