from pydantic import BaseModel


class VehicleResponse(BaseModel):
    id: int
    name: str
    weight: str
    length: str
    breadth: str
    height: str

    class Config:
        orm_mode = True


class ProductResponse(BaseModel):
    id: int
    name: str
    weight: str
    length: str
    breadth: str
    height: str

    class Config:
        orm_mode = True

