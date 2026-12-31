from deps import CurrentUser, LibraryServiceDep
from exceptions import (
    EpisodeNotAiredError,
    EpisodeNotFoundError,
    NoEpisodeError,
    NotInLibraryError,
    TitleNotFoundError,
)
from fastapi import APIRouter, HTTPException, status
from schemas.library import LibraryItemOut, LibraryPutIn, LibraryUpdateIn
from schemas.title import EpisodeId, TitleId

router = APIRouter(prefix="/users/me/library/{title_id}", tags=["library"])


def _not_in_library() -> HTTPException:
    return HTTPException(status.HTTP_404_NOT_FOUND, "Title is not in library")


@router.put("")
async def put_entry(
    title_id: TitleId, body: LibraryPutIn, user: CurrentUser, library: LibraryServiceDep
) -> LibraryItemOut:
    """Добавить тайтл в библиотеку. Если он уже там, меняется только статус."""
    try:
        return await library.put(user.id, title_id, body.status)
    except TitleNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Title not found") from e


@router.patch("")
async def update_entry(
    title_id: TitleId, body: LibraryUpdateIn, user: CurrentUser, library: LibraryServiceDep
) -> LibraryItemOut:
    try:
        return await library.update(user.id, title_id, body.model_dump(exclude_unset=True))
    except NotInLibraryError as e:
        raise _not_in_library() from e


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def remove_entry(title_id: TitleId, user: CurrentUser, library: LibraryServiceDep) -> None:
    try:
        await library.remove(user.id, title_id)
    except NotInLibraryError as e:
        raise _not_in_library() from e


@router.post("/episodes/next")
async def mark_next_episode(
    title_id: TitleId, user: CurrentUser, library: LibraryServiceDep
) -> LibraryItemOut:
    try:
        return await library.mark_next_episode(user.id, title_id)
    except NotInLibraryError as e:
        raise _not_in_library() from e
    except NoEpisodeError as e:
        raise HTTPException(status.HTTP_409_CONFLICT, "No aired episodes left") from e


@router.delete("/episodes/last")
async def unmark_last_episode(
    title_id: TitleId, user: CurrentUser, library: LibraryServiceDep
) -> LibraryItemOut:
    try:
        return await library.unmark_last_episode(user.id, title_id)
    except NotInLibraryError as e:
        raise _not_in_library() from e
    except NoEpisodeError as e:
        raise HTTPException(status.HTTP_409_CONFLICT, "No watched episodes") from e


@router.put("/episodes/{episode_id}")
async def mark_up_to(
    title_id: TitleId, episode_id: EpisodeId, user: CurrentUser, library: LibraryServiceDep
) -> LibraryItemOut:
    """Отметить серию и все вышедшие до неё. Если тайтла нет в библиотеке, он добавится."""
    try:
        return await library.mark_up_to(user.id, title_id, episode_id)
    except EpisodeNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Episode not found") from e
    except EpisodeNotAiredError as e:
        raise HTTPException(status.HTTP_409_CONFLICT, "Episode has not aired yet") from e


# после /episodes/last: иначе «last» попал бы сюда как номер серии
@router.delete("/episodes/{episode_id}")
async def unmark_from(
    title_id: TitleId, episode_id: EpisodeId, user: CurrentUser, library: LibraryServiceDep
) -> LibraryItemOut:
    """Снять отметки с серии и всех после неё."""
    try:
        return await library.unmark_from(user.id, title_id, episode_id)
    except NotInLibraryError as e:
        raise _not_in_library() from e
    except EpisodeNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Episode not found") from e
