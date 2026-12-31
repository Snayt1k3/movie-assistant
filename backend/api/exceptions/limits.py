class TooManyRequestsError(Exception):
    def __init__(self, retry_after: int):
        super().__init__(f"retry after {retry_after} s")
        # через сколько секунд можно пробовать снова
        self.retry_after = retry_after
