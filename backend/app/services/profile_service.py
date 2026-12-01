"""Student profile management and completion calculation service."""

from sqlalchemy.orm import Session

from app.core.constants import DomicileStatus
from app.models.student_profile import StudentProfile
from app.models.user import User
from app.repositories.profile_repository import ProfileRepository
from app.schemas.profile import (
    ProfileCompletionResponse,
    ProfilePatchRequest,
    ProfilePutRequest,
    ProfileResponse,
)


TRACKED_COMPLETION_FIELDS: list[tuple[str, str]] = [
    ("full_name", "user"),
    ("phone", "user"),
    ("date_of_birth", "profile"),
    ("domicile_status", "profile_domicile"),
    ("state", "profile"),
    ("district", "profile"),
    ("taluka", "profile"),
    ("village_city", "profile"),
    ("college_name", "profile"),
    ("university", "profile"),
    ("course", "profile"),
    ("academic_year", "profile"),
    ("admission_year", "profile"),
    ("student_category", "profile"),
]


class ProfileService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = ProfileRepository(db)

    def get_or_create_profile(self, user: User) -> StudentProfile:
        profile = self.repo.get_by_user_id(user.id)
        if profile is None:
            profile = StudentProfile(user_id=user.id, state="Maharashtra")
            self.repo.create(profile)
            self.db.commit()
            self.db.refresh(profile)
        return profile

    def compute_completion(self, user: User, profile: StudentProfile) -> ProfileCompletionResponse:
        completed: list[str] = []
        missing: list[str] = []

        for field_name, source in TRACKED_COMPLETION_FIELDS:
            if source == "user":
                val = getattr(user, field_name, None)
                filled = bool(val and str(val).strip())
            elif source == "profile_domicile":
                val = getattr(profile, field_name, None)
                filled = bool(val and val != DomicileStatus.UNKNOWN.value)
            else:
                val = getattr(profile, field_name, None)
                filled = val is not None and (not isinstance(val, str) or bool(val.strip()))

            if filled:
                completed.append(field_name)
            else:
                missing.append(field_name)

        total = len(TRACKED_COMPLETION_FIELDS)
        pct = round((len(completed) / total) * 100.0, 2) if total else 0.0
        return ProfileCompletionResponse(
            completion_percentage=pct,
            is_complete=len(missing) == 0,
            completed_fields=completed,
            missing_fields=missing,
        )

    def to_response(self, user: User, profile: StudentProfile) -> ProfileResponse:
        completion = self.compute_completion(user, profile)
        return ProfileResponse(
            id=profile.id,
            user_id=user.id,
            full_name=user.full_name,
            email=user.email,
            phone=user.phone,
            date_of_birth=profile.date_of_birth,
            gender=profile.gender,
            domicile_status=profile.domicile_status,
            state=profile.state,
            district=profile.district,
            taluka=profile.taluka,
            village_city=profile.village_city,
            college_name=profile.college_name,
            university=profile.university,
            course=profile.course,
            branch=profile.branch,
            academic_year=profile.academic_year,
            admission_year=profile.admission_year,
            graduation_year=profile.graduation_year,
            student_category=profile.student_category,
            scholarship_info=profile.scholarship_info,
            profile_completion=completion,
            created_at=profile.created_at,
            updated_at=profile.updated_at,
        )

    def get_profile(self, user: User) -> ProfileResponse:
        profile = self.get_or_create_profile(user)
        return self.to_response(user, profile)

    def replace_profile(self, user: User, payload: ProfilePutRequest) -> ProfileResponse:
        profile = self.get_or_create_profile(user)
        user.full_name = payload.full_name
        user.phone = payload.phone
        profile.date_of_birth = payload.date_of_birth
        profile.gender = payload.gender
        profile.domicile_status = payload.domicile_status.value
        profile.state = payload.state
        profile.district = payload.district
        profile.taluka = payload.taluka
        profile.village_city = payload.village_city
        profile.college_name = payload.college_name
        profile.university = payload.university
        profile.course = payload.course
        profile.branch = payload.branch
        profile.academic_year = payload.academic_year
        profile.admission_year = payload.admission_year
        profile.graduation_year = payload.graduation_year
        profile.student_category = payload.student_category.value if payload.student_category else None
        profile.scholarship_info = payload.scholarship_info

        self.db.commit()
        self.db.refresh(user)
        self.db.refresh(profile)
        return self.to_response(user, profile)

    def patch_profile(self, user: User, payload: ProfilePatchRequest) -> ProfileResponse:
        profile = self.get_or_create_profile(user)
        updates = payload.model_dump(exclude_unset=True)

        if "full_name" in updates and updates["full_name"] is not None:
            user.full_name = updates.pop("full_name")
        if "phone" in updates:
            user.phone = updates.pop("phone")

        if "domicile_status" in updates and updates["domicile_status"] is not None:
            updates["domicile_status"] = updates["domicile_status"].value
        if "student_category" in updates and updates["student_category"] is not None:
            updates["student_category"] = updates["student_category"].value

        for key, value in updates.items():
            setattr(profile, key, value)

        self.db.commit()
        self.db.refresh(user)
        self.db.refresh(profile)
        return self.to_response(user, profile)

    def get_completion(self, user: User) -> ProfileCompletionResponse:
        profile = self.get_or_create_profile(user)
        return self.compute_completion(user, profile)

