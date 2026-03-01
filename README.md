🩸 Nearby Blood Donor Finder
Real-Time Emergency Matching System

Day 4/30 — Real World Projects Challenge

A full-stack web application designed to instantly connect patients in need of emergency blood with nearby registered donors using real-time geolocation and secure communication.

This system focuses on speed, privacy, and practical emergency response.

🚨 Problem

In emergency situations, finding a compatible blood donor often involves:

Calling multiple contacts

Sharing WhatsApp forwards

Delays in locating nearby donors

Lack of structured matching

Time lost in coordination can cost lives.

💡 Solution

Nearby Blood Donor Finder provides:

Real-time geolocation-based donor matching

Radius-based proximity filtering

Secure WebSocket-based communication

Privacy-first encrypted chat

The goal is to reduce friction and improve response speed during critical moments.

🌟 Core Features
📍 Smart Radius Matching

Implements the Haversine formula on the backend

Matches donors within a 10 km radius

Sorts results by closest proximity

🌐 Real-Time Geolocation

Uses browser geolocation APIs

Automatically captures user coordinates

Enables instant distance-based filtering

🔐 End-to-End Encrypted Chat (E2EE)

WebSocket-based communication

AES-GCM 256-bit encryption

Encryption keys generated locally in the browser

Keys passed via URL fragments (#key=...)

Backend cannot decrypt or read messages

🎨 Modern UI

Glassmorphism-inspired interface

Smooth transitions and modal states

Responsive design for mobile and desktop

🛠 Tech Stack

Frontend

HTML5

Vanilla JavaScript

Tailwind CSS

Web Crypto API

Backend

Python 3

FastAPI

WebSockets

Database

SQLite

SQLAlchemy

📁 Project Structure
Nearby-Blood-Donor-Finder/
│
├── backend/
│   ├── main.py        # FastAPI application & WebSocket endpoints
│   ├── models.py      # Database models
│   ├── seed.py        # Dummy data generator
│   └── requirements.txt
│
├── frontend/
│   ├── index.html     # Main dashboard
│   ├── script.js      # Matching + chat logic
│   └── styles.css     # UI design
│
└── README.md
🚀 Installation & Setup
1️⃣ Backend Setup

Ensure Python 3.9+ is installed.

cd backend
pip install fastapi uvicorn sqlalchemy pydantic websockets
2️⃣ Start the Backend Server
python -m uvicorn main:app --reload

Backend runs at:

http://localhost:8000
3️⃣ (Optional) Seed Dummy Data

To populate the local SQLite database with sample donors:

python seed.py
4️⃣ Serve the Frontend
cd ../frontend
python -m http.server 8080

Open:

http://localhost:8080
🔒 Testing Secure Chat

Create a blood request.

Click “Find Nearby Donors.”

Select “Secure Chat” on a donor card.

A secure link will be generated:

http://localhost:8080/?chat=...#key=...

Open the link in a new incognito window.

Exchange encrypted messages between both sessions.

All WebSocket data is encrypted using AES-GCM 256-bit encryption.

🎯 Project Philosophy

This system was built to demonstrate:

Geospatial computation

Real-time WebSocket systems

Privacy-first architecture

Secure browser-based encryption

Practical emergency use cases

Built as part of the 30 Days 30 Projects Challenge, focusing on solving real-life problems using structured and accessible technology.

👨‍💻 Author

Developed by Bajjuri Rithish
GitHub: https://github.com/Rithish-2914