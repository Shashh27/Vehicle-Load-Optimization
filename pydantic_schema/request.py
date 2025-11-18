from pydantic import BaseModel, Field


class VehicleBase(BaseModel):
    name: str = Field(..., max_length=255)
    weight: str = Field(..., max_length=64)
    length: str = Field(..., max_length=64)
    breadth: str = Field(..., max_length=64)
    height: str = Field(..., max_length=64)


class VehicleCreate(VehicleBase):
    pass


class VehicleUpdate(BaseModel):
    name: str | None = Field(None, max_length=255)
    weight: str | None = Field(None, max_length=64)
    length: str | None = Field(None, max_length=64)
    breadth: str | None = Field(None, max_length=64)
    height: str | None = Field(None, max_length=64)


class ProductBase(BaseModel):
    name: str = Field(..., max_length=255)
    weight: str = Field(..., max_length=64)
    length: str = Field(..., max_length=64)
    breadth: str = Field(..., max_length=64)
    height: str = Field(..., max_length=64)


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: str | None = Field(None, max_length=255)
    weight: str | None = Field(None, max_length=64)
    length: str | None = Field(None, max_length=64)
    breadth: str | None = Field(None, max_length=64)
    height: str | None = Field(None, max_length=64)

