import re

from schemas.tmdb import Movie, Tv

CYRILLIC = re.compile("[а-яё]", re.IGNORECASE)


def is_worth_keeping(title: Movie | Tv, *, popular: float, min_votes: int) -> bool:
    """
    Нужен ли тайтл в каталоге.

    В TMDB сотни тысяч любительских роликов и пустых карточек. Берём тайтлы с постером,
    которые популярны, оценены зрителями или переведены на русский.
    """
    if title.adult or title.poster_path is None:
        return False
    name = title.title if isinstance(title, Movie) else title.name
    return (
        title.popularity >= popular
        or title.vote_count >= min_votes
        or CYRILLIC.search(name) is not None
    )
