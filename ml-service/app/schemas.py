from typing import Annotated
from pydantic import BaseModel, ConfigDict, Field

Grade = Annotated[float, Field(ge=0, le=10)]
Percent = Annotated[float, Field(ge=0, le=100)]
Count = Annotated[int, Field(ge=0)]
Level = Annotated[int, Field(ge=1, le=5)]
Ratio = Annotated[float, Field(ge=0, le=1)]


class Features(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, allow_inf_nan=False)
    cgpa: Grade
    tenth_marks: Percent
    twelfth_marks: Percent
    backlog_count: Count
    project_count: Count
    internship_count: Count
    certificate_count: Count
    achievement_count: Count
    communication_level: Level
    required_skill_match_ratio: Ratio
    preferred_skill_match_ratio: Ratio
    company_min_cgpa: Grade
    company_min_tenth: Percent
    company_min_twelfth: Percent
    company_max_backlogs: Count
    company_min_communication: Level
    company_min_projects: Count
    company_min_internships: Count
    company_min_certificates: Count
    cgpa_margin: float
    communication_margin: int


FEATURES = tuple(Features.model_fields)
