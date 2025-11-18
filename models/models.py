from sqlalchemy import Column, Integer, String

from db import Base


class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(255), nullable=False)
    weight = Column(String(64), nullable=False)
    length = Column(String(64), nullable=False)
    breadth = Column(String(64), nullable=False)
    height = Column(String(64), nullable=False)


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(255), nullable=False)
    weight = Column(String(64), nullable=False)
    length = Column(String(64), nullable=False)
    breadth = Column(String(64), nullable=False)
    height = Column(String(64), nullable=False)

