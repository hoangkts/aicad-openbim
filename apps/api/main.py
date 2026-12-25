from fastapi import FastAPI
from apps.api.routes import models, elements, issues

app = FastAPI(
    title="AiCAD Web OpenBIM Studio API",
    version="1.0.0",
    description="Backend API for AiCAD OpenBIM capabilities"
)

app.include_router(models.router, prefix="/api/v1")
app.include_router(elements.router, prefix="/api/v1")
app.include_router(issues.router, prefix="/api/v1")

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "AiCAD API"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
