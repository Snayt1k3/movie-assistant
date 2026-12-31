class ReviewNotFoundError(Exception):
    pass


class CommentNotFoundError(Exception):
    pass


class CommentForbiddenError(Exception):
    """Удалить комментарий может его автор или автор рецензии."""
