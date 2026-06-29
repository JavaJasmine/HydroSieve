"""
HydroSieve Expert System Rules Engine
Deterministic pipeline generation based on influent water quality parameters.
"""

from __future__ import annotations
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.models import PipelineInput


def _cost_factor(daily_volume: int) -> float:
    """Scale cost proportionally with volume (log-linear)."""
    if daily_volume <= 10_000:
        return 1.0
    elif daily_volume <= 100_000:
        return 2.5
    elif daily_volume <= 500_000:
        return 5.0
    else:
        return 9.0


def generate_pipeline_layout(inputs) -> list[dict]:
    """
    Expert-system rules engine that generates a deterministic treatment pipeline
    based on influent characteristics and budget tier.

    Args:
        inputs: PipelineInput validated Pydantic model

    Returns:
        list[dict] — Ordered list of treatment node descriptors
    """
    cf = _cost_factor(inputs.daily_volume)
    pipeline: list[dict] = []
    running_bod = float(inputs.bod)
    running_tss = float(inputs.tss)

    # -----------------------------------------------------------------------
    # 1. ALWAYS: Inlet Node
    # -----------------------------------------------------------------------
    pipeline.append({
        "id": "node_inlet",
        "name": "Greywater Inlet",
        "type": "system",
        "efficiency": "Raw influent collection point",
        "cost": int(5_000 * cf),
        "output_bod": running_bod,
    })

    # -----------------------------------------------------------------------
    # 2. PRIMARY PHASE
    # -----------------------------------------------------------------------
    if inputs.tss > 100 or inputs.water_source == "Kitchen":
        # Coarse Screen
        tss_after_screen = running_tss * 0.70
        pipeline.append({
            "id": "node_coarse_screen",
            "name": "Coarse Screen",
            "type": "primary",
            "efficiency": "Removes ~30% of large particulates & debris",
            "cost": int(8_000 * cf),
            "output_bod": running_bod * 0.95,
        })
        running_tss = tss_after_screen
        running_bod *= 0.95

        # Sedimentation Tank
        pipeline.append({
            "id": "node_sedimentation",
            "name": "Sedimentation Tank",
            "type": "primary",
            "efficiency": "Removes 85% of Large Particles via gravity settling",
            "cost": int(25_000 * cf),
            "output_bod": running_bod * 0.80,
        })
        running_tss *= 0.15
        running_bod *= 0.80

    # -----------------------------------------------------------------------
    # 3. BIOLOGICAL PHASE
    # -----------------------------------------------------------------------
    if inputs.bod > 150 or inputs.cod > 300:
        pipeline.append({
            "id": "node_mbbr",
            "name": "Moving Bed Biofilm Reactor (MBBR)",
            "type": "biological",
            "efficiency": "Degrades 90% of dissolved organics via attached biofilm",
            "cost": int(65_000 * cf),
            "output_bod": running_bod * 0.10,
        })
        running_bod *= 0.10
    else:
        pipeline.append({
            "id": "node_aerated_eq",
            "name": "Aerated Equalization Tank",
            "type": "biological",
            "efficiency": "Reduces BOD by 60% via aerobic stabilization",
            "cost": int(20_000 * cf),
            "output_bod": running_bod * 0.40,
        })
        running_bod *= 0.40

    # -----------------------------------------------------------------------
    # 4. CHEMICAL / TERTIARY PHASE
    # -----------------------------------------------------------------------
    if inputs.water_source in ("Laundry", "Mixed Commercial"):
        # Multi-Media Sand Filter
        pipeline.append({
            "id": "node_sand_filter",
            "name": "Multi-Media Sand Filter",
            "type": "tertiary",
            "efficiency": "Removes 95% of residual TSS & surfactant carry-over",
            "cost": int(30_000 * cf),
            "output_bod": running_bod * 0.85,
        })
        running_bod *= 0.85
        running_tss *= 0.05

        # Activated Carbon Filter
        pipeline.append({
            "id": "node_ac_filter",
            "name": "Activated Carbon Filter",
            "type": "tertiary",
            "efficiency": "Adsorbs 80% of detergents, VOCs & colour",
            "cost": int(22_000 * cf),
            "output_bod": running_bod * 0.80,
        })
        running_bod *= 0.80

    # -----------------------------------------------------------------------
    # 5. ADVANCED FILTRATION
    # -----------------------------------------------------------------------
    if inputs.budget == "high" and inputs.tss > 50:
        pipeline.append({
            "id": "node_uf_membrane",
            "name": "Ultrafiltration (UF) Membrane",
            "type": "advanced",
            "efficiency": "Rejects >99% of bacteria, protozoa & colloidal solids",
            "cost": int(90_000 * cf),
            "output_bod": running_bod * 0.05,
        })
        running_bod *= 0.05
        running_tss *= 0.01

    # -----------------------------------------------------------------------
    # 6. DISINFECTION PHASE
    # -----------------------------------------------------------------------
    if inputs.budget == "low":
        pipeline.append({
            "id": "node_chlorination",
            "name": "Chlorination Unit",
            "type": "disinfection",
            "efficiency": "Inactivates >99.9% of pathogens via Cl₂ dosing",
            "cost": int(7_000 * cf),
            "output_bod": running_bod * 0.98,
        })
        running_bod *= 0.98
    else:
        # medium or high
        pipeline.append({
            "id": "node_uv_disinfector",
            "name": "UV Disinfector",
            "type": "disinfection",
            "efficiency": "Inactivates >99.99% of pathogens without chemicals",
            "cost": int(18_000 * cf),
            "output_bod": running_bod * 0.99,
        })
        running_bod *= 0.99

    # -----------------------------------------------------------------------
    # 7. ALWAYS: Recycled Water Outlet Node
    # -----------------------------------------------------------------------
    pipeline.append({
        "id": "node_outlet",
        "name": "Recycled Water Outlet",
        "type": "system",
        "efficiency": f"Final effluent BOD ≈ {running_bod:.2f} mg/L (from {inputs.bod:.1f} mg/L)",
        "cost": int(4_000 * cf),
        "output_bod": running_bod,
    })

    return pipeline
