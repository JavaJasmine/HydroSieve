"""
HydroSieve — FastAPI Application Entry Point
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.models import PipelineInput, PipelineOutput
from app.core.rules import generate_pipeline_layout

app = FastAPI(
    title="HydroSieve API",
    description="Generative System-Design Engine for Greywater Recycling",
    version="1.0.0",
)

# ---------------------------------------------------------------------------
# CORS — allow the Vite dev server (and any origin for convenience)
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["Health"])
async def root():
    return {"status": "ok", "service": "HydroSieve API v1"}


@app.post("/api/v1/design/generate", response_model=PipelineOutput, tags=["Design"])
async def generate_design(payload: PipelineInput):
    """
    Accept validated influent parameters and return a deterministic
    treatment pipeline layout with node details, costs, and BOD tracking.
    """
    try:
        nodes = generate_pipeline_layout(payload)
        total_cost = sum(n["cost"] for n in nodes)

        # Compute quality summary for analytics panel
        inlet_bod = payload.bod
        outlet_bod = nodes[-1]["output_bod"]
        bod_removal = round(((inlet_bod - outlet_bod) / inlet_bod) * 100, 1) if inlet_bod > 0 else 0.0

        summary = {
            "inlet_bod": inlet_bod,
            "outlet_bod": round(outlet_bod, 2),
            "bod_removal_pct": bod_removal,
            "inlet_tss": payload.tss,
            "total_nodes": len(nodes),
            "daily_volume": payload.daily_volume,
            "water_source": payload.water_source,
            "budget": payload.budget,
        }

        return PipelineOutput(nodes=nodes, total_cost=total_cost, summary=summary)

    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
