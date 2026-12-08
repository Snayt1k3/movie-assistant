class NotInLibraryError(Exception):
    pass


class NoEpisodeError(Exception):
    """Нет серии, которую можно отметить или снять: всё вышедшее просмотрено, либо это фильм."""
