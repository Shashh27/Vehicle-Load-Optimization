from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from db import Base, engine
from routes import product, vehicle , optimize

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Vehicle Optimisation API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(vehicle.router)
app.include_router(product.router)
app.include_router(optimize.router)


@app.get("/health")
def health_check():
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("Backend.main:app", host="0.0.0.0", port=8000, reload=True)

