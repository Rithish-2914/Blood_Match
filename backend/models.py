import datetime
from sqlalchemy import Boolean, Column, Integer, String, Float, DateTime
from .database import Base

class Donor(Base):
    __tablename__ = "donors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    blood_group = Column(String, index=True)
    phone = Column(String, index=True)
    latitude = Column(Float)
    longitude = Column(Float)
    available = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class Request(Base):
    __tablename__ = "requests"

    id = Column(Integer, primary_key=True, index=True)
    blood_group = Column(String, index=True)
    hospital = Column(String, index=True)
    latitude = Column(Float)
    longitude = Column(Float)
    urgency = Column(String, index=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
