import logging

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse

from exceptions.limits import TooManyRequestsError

logger = logging.getLogger(__name__)


async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    # подробности только в лог, клиенту не отдаём внутренности
    logger.exception("unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Internal server error"},
    )


async def too_many_requests_handler(request: Request, exc: TooManyRequestsError) -> JSONResponse:
    return JSONResponse(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        content={"detail": "Too many requests"},
        headers={"Retry-After": str(exc.retry_after)},
    )


def register_exception_handlers(app: FastAPI) -> None:
    app.add_exception_handler(TooManyRequestsError, too_many_requests_handler)
    app.add_exception_handler(Exception, unhandled_exception_handler)
