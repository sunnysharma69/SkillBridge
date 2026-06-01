# SkillBridge India 🇮🇳

SkillBridge India is an AI-powered trust and local matching platform designed to connect skilled workers (electricians, plumbers, carpenters, tutors, and technicians) with customers in India. It addresses language barriers, skill verification, and location-based matching using the MERN stack and a Python NLP service.

## Key Features

1. **AI Skill Verification**: Workers can complete technical quizzes and submit voice pitches describing their expertise. A Python service evaluates their input using keyword density and semantic verification, awarding trust badges (Gold, Silver, Bronze).
2. **Multilingual Access**: A translation layer supports English, Hindi (हिन्दी), Marathi (मराठी), Tamil (தமிழ்), and Bengali (বাংলা) for low-literacy users.
3. **Proximity-Based Matching**: Suggests local workers based on coordinates, category filters, and language matches using TF-IDF matching and location heuristic scores.
4. **End-to-End Booking Lifecycle**: Request scheduling, status updates (Pending -> Accepted -> Completed), and transparent rating updates.
5. **Interactive Map Visualizer**: Visual representation of service professionals on a local map of Mumbai.
6. **Graceful Fallbacks**: The application is designed to function smoothly even if the Python AI service or local MongoDB is offline during initial assessment.

---

## Folder Structure

```text
skillbridge-india/
├── backend/            # Express.js & MongoDB API service (Port 5000)
├── frontend/           # React + Vite Client (Port 3000)
├── ai_service/         # Python FastAPI AI & translation service (Port 8000)
├── package.json        # Root workspace package file
└── README.md           # Instructions
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v16+)
- [Python 3.8+](https://www.python.org/)
- [MongoDB](https://www.mongodb.com/) (Make sure MongoDB is installed and running locally on port 27017)

### Local Dev Server Quickstart

The root directory contains pre-configured scripts to launch all three servers simultaneously:

1. Open your terminal in the root directory:
   ```bash
   cd C:\Users\maver\.gemini\antigravity\scratch\skillbridge-india
   ```

2. Run the concurrent startup script:
   ```bash
   npm run dev
   ```

This will run:
- React frontend on [http://localhost:3000](http://localhost:3000)
- Express backend on [http://localhost:5000](http://localhost:5000)
- Python FastAPI service on [http://localhost:8000](http://localhost:8000)

---

## Interactive Testing Workflow

To review the application easily:

1. **Sign In**: Select one of the prepared **Quick Evaluation Accounts** on the right side of the landing page.
2. **Review as Worker**: Log in as a worker (e.g. Ramesh - Plumber or Manoj - Electrician). Open the **AI Skill Verification** panel, complete the quiz, record/enter a speech pitch, and submit to verify.
3. **Review as Customer**: Log in as a customer (e.g. Rajesh). Try typing a search query like *"Experienced electrician who knows Hindi"* or select a suggestion tag to test the voice translation helper.
4. **Perform a Booking**: Click **Book Service** on a worker card, input details, and submit.
5. **Role Swapping**: Toggle the **Switch View** button in the header at any time to alternate between worker and customer perspectives and see real-time updates!
