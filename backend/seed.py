import sys
import os

# Add the parent directory to sys.path to allow importing from the backend module
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.database import SessionLocal, engine
from backend.models import Base, Donor

# Create tables if not exist
Base.metadata.create_all(bind=engine)

def seed_db():
    db = SessionLocal()
    
    # Check if we already have donors
    if db.query(Donor).count() > 0:
        print("Database already contains donors. Skipping seed.")
        return

    print("Seeding database with dummy donors...")

    # Center is approximately 40.7128, -74.0060 (New York) based on our mock location
    dummy_donors = [
        # Very close donors (< 2km)
        Donor(name="Alice Smith", blood_group="A+", phone="555-0101", latitude=40.7138, longitude=-74.0050, available=True),
        Donor(name="Bob Jones", blood_group="O+", phone="555-0102", latitude=40.7118, longitude=-74.0070, available=True),
        Donor(name="Charlie Davis", blood_group="B-", phone="555-0103", latitude=40.7140, longitude=-74.0040, available=True),
        
        # Medium distance donors (2km - 6km)
        Donor(name="David Miller", blood_group="A+", phone="555-0104", latitude=40.7328, longitude=-73.9860, available=True),
        Donor(name="Eve Wilson", blood_group="O-", phone="555-0105", latitude=40.6928, longitude=-74.0260, available=True),
        Donor(name="Frank Taylor", blood_group="AB+", phone="555-0106", latitude=40.7428, longitude=-73.9760, available=True),
        
        # Far donors (7km - 10km)
        Donor(name="Grace Brown", blood_group="A+", phone="555-0107", latitude=40.7828, longitude=-73.9560, available=True),
        Donor(name="Henry White", blood_group="O+", phone="555-0108", latitude=40.6428, longitude=-74.0560, available=True),
        
        # Too far donors (> 10km) - should NOT show up
        Donor(name="Ivy Green", blood_group="A+", phone="555-0109", latitude=40.9128, longitude=-73.8060, available=True),
        Donor(name="Jack Black", blood_group="O+", phone="555-0110", latitude=40.5128, longitude=-74.2060, available=True),
        
        # Unavailable donor (Should NOT show up)
        Donor(name="Kevin Red", blood_group="A+", phone="555-0111", latitude=40.7128, longitude=-74.0060, available=False)
    ]

    db.add_all(dummy_donors)
    db.commit()
    print(f"Successfully added {len(dummy_donors)} dummy donors!")
    
    db.close()

if __name__ == "__main__":
    seed_db()
