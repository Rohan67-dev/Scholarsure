"""Student profile schemas."""

from datetime import date, datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field, field_validator, model_validator

from app.core.constants import DomicileStatus, StudentCategory
from app.utils.validators import is_valid_phone, normalize_phone


class ScholarshipProfileInfo(BaseModel):
    declared_annual_income: float | None = Field(default=None, ge=0)
    is_hosteller: bool | None = None
    previous_year_percentage: float | None = Field(default=None, ge=0, le=100)
    has_disability: bool | None = None
    mahadbt_applicant_type: str | None = Field(default=None, max_length=80)


class ProfileBase(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    phone: str | None = Field(default=None, max_length=20)
    date_of_birth: date | None = None
    gender: str | None = Field(default=None, max_length=32)
    domicile_status: DomicileStatus = DomicileStatus.UNKNOWN
    state: str | None = Field(default=None, max_length=100)
    district: str | None = Field(default=None, max_length=100)
    taluka: str | None = Field(default=None, max_length=100)
    village_city: str | None = Field(default=None, max_length=120)
    college_name: str | None = Field(default=None, max_length=255)
    university: str | None = Field(default=None, max_length=255)
    course: str | None = Field(default=None, max_length=150)
    branch: str | None = Field(default=None, max_length=150)
    academic_year: str | None = Field(default=None, max_length=50)
    admission_year: int | None = Field(default=None, ge=1990, le=2100)
    graduation_year: int | None = Field(default=None, ge=1990, le=2100)
    student_category: StudentCategory | None = None
    scholarship_info: dict[str, Any] | None = None

    @field_validator("phone")
    @classmethod
    def clean_phone(cls, value: str | None) -> str | None:
        normalized = normalize_phone(value)
        if not is_valid_phone(normalized):
            raise ValueError("Invalid phone number format.")
        return normalized

    @model_validator(mode="after")
    def validate_years(self) -> "ProfileBase":
        if (
            self.admission_year is not None
            and self.graduation_year is not None
            and self.graduation_year < self.admission_year
        ):
            raise ValueError("Graduation year cannot be earlier than admission year.")
        return self


class ProfilePutRequest(ProfileBase):
    full_name: str = Field(min_length=2, max_length=150)


class ProfilePatchRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    phone: str | None = Field(default=None, max_length=20)
    date_of_birth: date | None = None
    gender: str | None = Field(default=None, max_length=32)
    domicile_status: DomicileStatus | None = None
    state: str | None = Field(default=None, max_length=100)
    district: str | None = Field(default=None, max_length=100)
    taluka: str | None = Field(default=None, max_length=100)
    village_city: str | None = Field(default=None, max_length=120)
    college_name: str | None = Field(default=None, max_length=255)
    university: str | None = Field(default=None, max_length=255)
    course: str | None = Field(default=None, max_length=150)
    branch: str | None = Field(default=None, max_length=150)
    academic_year: str | None = Field(default=None, max_length=50)
    admission_year: int | None = Field(default=None, ge=1990, le=2100)
    graduation_year: int | None = Field(default=None, ge=1990, le=2100)
    student_category: StudentCategory | None = None
    scholarship_info: dict[str, Any] | None = None

    @field_validator("phone")
    @classmethod
    def clean_phone(cls, value: str | None) -> str | None:
        normalized = normalize_phone(value)
        if not is_valid_phone(normalized):
            raise ValueError("Invalid phone number format.")
        return normalized


class ProfileCompletionResponse(BaseModel):
    completion_percentage: float
    is_complete: bool
    completed_fields: list[str]
    missing_fields: list[str]


class ProfileResponse(BaseModel):
    id: UUID
    user_id: UUID
    full_name: str
    email: str
    phone: str | None
    date_of_birth: date | None
    gender: str | None
    domicile_status: str
    state: str | None
    district: str | None
    taluka: str | None
    village_city: str | None
    college_name: str | None
    university: str | None
    course: str | None
    branch: str | None
    academic_year: str | None
    admission_year: int | None
    graduation_year: int | None
    student_category: str | None
    scholarship_info: dict[str, Any] | None
    profile_completion: ProfileCompletionResponse
    created_at: datetime
    updated_at: datetime

