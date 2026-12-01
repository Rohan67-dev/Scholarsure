"""Student profile endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.common import success_response
from app.schemas.profile import ProfilePatchRequest, ProfilePutRequest
from app.services.profile_service import ProfileService


router = APIRouter(prefix="/profile", tags=["Student Profile"])


@router.get("")
def get_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = ProfileService(db).get_profile(current_user)
    return success_response("Student profile retrieved", profile.model_dump(mode="json"))


@router.put("")
def replace_profile(
    payload: ProfilePutRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = ProfileService(db).replace_profile(current_user, payload)
    return success_response("Student profile updated", profile.model_dump(mode="json"))


@router.patch("")
def patch_profile(
    payload: ProfilePatchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = ProfileService(db).patch_profile(current_user, payload)
    return success_response("Student profile updated", profile.model_dump(mode="json"))


@router.get("/completion")
def get_profile_completion(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    completion = ProfileService(db).get_completion(current_user)
    return success_response("Profile completion calculated", completion.model_dump(mode="json"))

