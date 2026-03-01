from fastapi import FastAPI, Depends, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Dict
from pydantic import BaseModel
import datetime

from . import models, database, utils

# Create database tables
models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="Nearby Blood Donor Finder API")

# Setup CORS to allow frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency to get DB session
def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Pydantic models for request validation
class DonorCreate(BaseModel):
    name: str
    blood_group: str
    phone: str
    latitude: float
    longitude: float
    available: bool = True

class BloodRequestCreate(BaseModel):
    blood_group: str
    hospital: str
    latitude: float
    longitude: float
    urgency: str

class DonorResponse(BaseModel):
    id: int
    name: str
    blood_group: str
    phone: str
    latitude: float
    longitude: float
    available: bool

    class Config:
        from_attributes = True
        orm_mode = True

class MatchedDonorResponse(BaseModel):
    name: str
    phone: str
    distance_km: float

class MatchResponse(BaseModel):
    matched_donors: List[MatchedDonorResponse]

# WebSocket Connection Manager for E2EE Chat
class ConnectionManager:
    def __init__(self):
        # room_id -> list of connected WebSockets
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, room_id: str):
        await websocket.accept()
        if room_id not in self.active_connections:
            self.active_connections[room_id] = []
        self.active_connections[room_id].append(websocket)

    def disconnect(self, websocket: WebSocket, room_id: str):
        if room_id in self.active_connections:
            self.active_connections[room_id].remove(websocket)
            if len(self.active_connections[room_id]) == 0:
                del self.active_connections[room_id]

    async def broadcast_to_room(self, message: str, room_id: str, sender: WebSocket):
        if room_id in self.active_connections:
            for connection in self.active_connections[room_id]:
                if connection != sender:
                    await connection.send_text(message)

manager = ConnectionManager()

@app.post("/register-donor", response_model=DonorResponse)
def register_donor(donor: DonorCreate, db: Session = Depends(get_db)):
    db_donor = models.Donor(**donor.model_dump() if hasattr(donor, 'model_dump') else donor.dict())
    db.add(db_donor)
    db.commit()
    db.refresh(db_donor)
    return db_donor

@app.post("/request-blood")
def request_blood(req: BloodRequestCreate, db: Session = Depends(get_db)):
    db_req = models.Request(**req.model_dump() if hasattr(req, 'model_dump') else req.dict())
    db.add(db_req)
    db.commit()
    db.refresh(db_req)
    return {"message": "Request logged successfully", "request_id": db_req.id}

@app.get("/donors", response_model=List[DonorResponse])
def get_donors(db: Session = Depends(get_db)):
    return db.query(models.Donor).all()

@app.get("/match/{request_id}", response_model=MatchResponse)
def get_match(request_id: int, db: Session = Depends(get_db)):
    req = db.query(models.Request).filter(models.Request.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    
    # Get all available donors with matching blood group
    donors = db.query(models.Donor).filter(
        models.Donor.blood_group == req.blood_group,
        models.Donor.available == True
    ).all()
    
    matched_donors = []
    for donor in donors:
        distance = utils.calculate_haversine_distance(
            req.latitude, req.longitude, donor.latitude, donor.longitude
        )
        if distance <= 10.0:  # Within 10 km radius
            matched_donors.append({
                "name": donor.name,
                "phone": donor.phone,
                "distance_km": distance
            })
            
    # Sort by nearest first
    matched_donors.sort(key=lambda x: x["distance_km"])
    
    return {"matched_donors": matched_donors}

# E2EE Chat Relay Endpoint
@app.websocket("/ws/chat/{room_id}")
async def websocket_endpoint(websocket: WebSocket, room_id: str):
    await manager.connect(websocket, room_id)
    try:
        while True:
            # We simply receive the encrypted JSON payload as text
            data = await websocket.receive_text()
            # And blindly broadcast it to everyone else in the same room
            await manager.broadcast_to_room(data, room_id, websocket)
    except WebSocketDisconnect:
        manager.disconnect(websocket, room_id)
