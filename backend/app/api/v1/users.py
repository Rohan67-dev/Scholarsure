"""User account endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.common import success_response
from app.schemas.user import UserResponse, UserUpdateRequest


router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me")
def get_current_account(current_user: User = Depends(get_current_user)):
    return success_response(
        "User account retrieved",
        UserResponse.model_validate(current_user).model_dump(mode="json"),
    )


@router.patch("/me")
def update_current_account(
    payload: UserUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    updates = payload.model_dump(exclude_unset=True)
    for k, v in updates.items():
        if v is not None or k == "phone":
            setattr(current_user, k, v)
    db.commit()
    db.refresh(current_user)
    return success_response(
        "User account updated",
        UserResponse.model_validate(current_user).model_dump(mode="json"),
    )

