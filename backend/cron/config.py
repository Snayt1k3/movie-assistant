from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    tmdb_read_api_key: str
    tmdb_language: str = "ru-RU"
    # ниже порога тайтлы даже не запрашиваем: там больше 90% пустых карточек без оценок.
    # Остаётся ~590 тыс. фильмов и ~130 тыс. сериалов, их отбирает is_worth_keeping
    tmdb_min_popularity: dict[str, float] = {"movie": 0.3, "tv": 0.6}
    # от этой популярности берём тайтл и без оценок: новинки и анонсы
    tmdb_popular: float = 3.0
    tmdb_min_votes: int = 3
    # TMDB держит около 50 rps с одного IP
    tmdb_concurrency: int = 20
    # сериалы этих типов не импортируем: тысячи выпусков, которые никто не отмечает
    tmdb_skip_tv_types: set[str] = {"News", "Talk Show"}


settings = Settings()
