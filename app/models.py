from pydantic import BaseModel, Field
from enum import Enum


class WaterSource(str, Enum):
    kitchen = "Kitchen"
    laundry = "Laundry"
    mixed_commercial = "Mixed Commercial"


class Budget(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"


class PipelineInput(BaseModel):
    water_source: WaterSource = Field(..., description="Source of greywater")
    daily_volume: int = Field(
        ...,
        ge=1000,
        le=1_000_000,
        description="Daily volume in Liters (1,000 – 1,000,000)"
    )
    ph: float = Field(
        ...,
        ge=0.0,
        le=14.0,
        description="pH level of influent water"
    )
    tss: float = Field(
        ...,
        ge=0.0,
        le=1000.0,
        description="Total Suspended Solids in mg/L"
    )
    bod: float = Field(
        ...,
        ge=0.0,
        le=1000.0,
        description="Biochemical Oxygen Demand in mg/L"
    )
    cod: float = Field(
        ...,
        ge=0.0,
        le=2000.0,
        description="Chemical Oxygen Demand in mg/L"
    )
    budget: Budget = Field(..., description="Budget tier for the project")


class PipelineOutput(BaseModel):
    nodes: list[dict]
    total_cost: int
    summary: dict
