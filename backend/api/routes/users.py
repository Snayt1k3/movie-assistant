from typing import Annotated

from deps import AccountServiceDep, CurrentUser, OptionalUser, RequestLimitsDep, UserServiceDep
from exceptions import (
    CannotFollowSelfError,
    ProfileHiddenError,
    UsernameTakenError,
    UserNotFoundError,
    WrongPasswordError,
)
from fastapi import APIRouter, HTTPException, Query, status
from schemas.library import LibraryItemOut, LibraryParams
from schemas.pagination import Page, PageParams
from schemas.review import ReviewOut
from schemas.user import (
    AccountDeleteIn,
    ProfileOut,
    UserOut,
    UserRef,
    UserSearchItem,
    UserSearchParams,
    UserShort,
    UserUpdateIn,
)

router = APIRouter(prefix="/users", tags=["users"])


# не /users/search: «search» — допустимый username, его профиль стал бы недоступен
@router.get("")
async def search(
    params: Annotated[UserSearchParams, Query()], user: CurrentUser, users: UserServiceDep
) -> Page[UserSearchItem]:
    """Поиск людей по username и имени. Себя и профилей «только я» в выдаче нет."""
    return await users.search(user, params)


@router.get("/me")
async def me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)


@router.patch("/me")
async def update_me(body: UserUpdateIn, user: CurrentUser, users: UserServiceDep) -> UserOut:
    try:
        updated = await users.update_me(user, body.model_dump(mode="json", exclude_unset=True))
    except UsernameTakenError as e:
        raise HTTPException(status.HTTP_409_CONFLICT, "Username already taken") from e
    return UserOut.model_validate(updated)


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
async def delete_me(
    body: AccountDeleteIn, user: CurrentUser, account: AccountServiceDep, limits: RequestLimitsDep
) -> None:
    """Удалить аккаунт со всеми данными. Восстановить его нельзя."""
    await limits.delete_account(user.id)
    try:
        await account.delete(user, body.password)
    except WrongPasswordError as e:
        # не 401: токен в порядке, входить заново не нужно
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Wrong password") from e


@router.get("/{user_ref}")
async def profile(user_ref: UserRef, viewer: OptionalUser, users: UserServiceDep) -> ProfileOut:
    try:
        return await users.get_profile(user_ref, viewer)
    except UserNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found") from e


@router.get("/{user_ref}/library")
async def library(
    user_ref: UserRef,
    params: Annotated[LibraryParams, Query()],
    viewer: OptionalUser,
    users: UserServiceDep,
) -> Page[LibraryItemOut]:
    try:
        return await users.library(user_ref, viewer, params)
    except UserNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found") from e
    except ProfileHiddenError as e:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Profile is hidden") from e


@router.get("/{user_ref}/reviews")
async def reviews(
    user_ref: UserRef,
    params: Annotated[PageParams, Query()],
    viewer: OptionalUser,
    users: UserServiceDep,
) -> Page[ReviewOut]:
    """Рецензии пользователя, которые зрителю можно читать, новые первыми."""
    try:
        return await users.reviews(user_ref, viewer, params)
    except UserNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found") from e
    except ProfileHiddenError as e:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Profile is hidden") from e


@router.get("/{user_ref}/followers")
async def followers(
    user_ref: UserRef,
    params: Annotated[PageParams, Query()],
    viewer: OptionalUser,
    users: UserServiceDep,
) -> Page[UserShort]:
    try:
        return await users.followers(user_ref, viewer, params)
    except UserNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found") from e
    except ProfileHiddenError as e:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Profile is hidden") from e


@router.get("/{user_ref}/following")
async def following(
    user_ref: UserRef,
    params: Annotated[PageParams, Query()],
    viewer: OptionalUser,
    users: UserServiceDep,
) -> Page[UserShort]:
    try:
        return await users.following(user_ref, viewer, params)
    except UserNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found") from e
    except ProfileHiddenError as e:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Profile is hidden") from e


@router.put("/{user_ref}/follow", status_code=status.HTTP_204_NO_CONTENT)
async def follow(user_ref: UserRef, user: CurrentUser, users: UserServiceDep) -> None:
    try:
        await users.follow(user, user_ref)
    except UserNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found") from e
    except CannotFollowSelfError as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Cannot follow yourself") from e


@router.delete("/{user_ref}/follow", status_code=status.HTTP_204_NO_CONTENT)
async def unfollow(user_ref: UserRef, user: CurrentUser, users: UserServiceDep) -> None:
    try:
        await users.unfollow(user, user_ref)
    except UserNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found") from e
