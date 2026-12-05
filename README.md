<div align="center">

# 🌍 GreenPulse AI

### Everyday Sustainability Tracking, EcoSnap Streaks & Multilingual Voice AI Advisor

[![Live Application](https://img.shields.io/badge/Live%20App-Vercel-black?style=for-the-badge&logo=vercel)](https://greenpulse-platform.vercel.app)
[![API Docs](https://img.shields.io/badge/API%20Docs-Render-46E3B7?style=for-the-badge&logo=render)](https://greenpulse-api-wv14.onrender.com/docs)
[![GitHub Repository](https://img.shields.io/badge/GitHub-greenpulse--ai-181717?style=for-the-badge&logo=github)](https://github.com/Poojareddy327/greenpulse-ai)

</div>

---

## 📱 About the Application

**GreenPulse AI** is a full-stack sustainability web application built to make eco-friendly living simple, personal, and rewarding for everyday users. Instead of leaving people with dry statistics, the application brings together real-time carbon and water footprint tracking, daily photo-verified habit streaks, visual progress analytics, and an interactive AI EcoAdvisor that users can chat or talk with in English, Telugu, and Telugish.

---

## ❗ The Problem

Most people care about the environment and want to lower their utility and fuel expenses, yet existing carbon trackers fail to connect with everyday life. Traditional tools only display abstract numbers like metric tons of CO₂ without explaining what causes them or how to reduce them in practical ways. On top of that, there is very little daily motivation to stick with eco-friendly habits, and almost no regional-language voice support for users who prefer natural conversation over reading technical charts.

---

## 💡 Our Solution

**GreenPulse AI** solves this by connecting environmental impact directly to daily routines, real rupee savings, and consistent habit building. It translates everyday choices—commuting, air conditioner usage, showers, diet, and recycling—into clear monthly footprints and actionable advice. Through a friendly **Voice + Chat AI EcoAdvisor** powered by Google Gemini and Murf AI, users get deep, relatable explanations in their preferred language, while **EcoSnap Daily Streaks** turns sustainability into a fun daily check-in rewarded with EcoPoints and a 100-day live plant reward.

---

## ✨ Features

### 1. 🧮 Carbon & Water Calculator + Smart Bill Scanner
Estimate your monthly environmental impact in seconds without spreadsheets. Choose from three quick lifestyle presets—**Student**, **Urban Pro**, or **Family Home**—switch between miles and kilometers, or upload a monthly electricity bill photo (**Scan Bill**) so Gemini Vision auto-fills kWh usage and creates a rupee-savings plan. Click **Calculate Impact & Save** to generate your **0–100 EcoScore**, monthly CO₂/water breakdown, and downloadable PNG **Eco-Wrapped Card**.

### 2. 📊 Personal Impact Dashboard & What-If Simulator
Track your entire sustainability journey from one visual workspace synced with your Calculator, scanned bills, and EcoSnap streaks. Includes an interactive **What-If Money & Carbon Simulator** (previewing AC 24°C, metro/cycling, standby/LEDs, and rooftop solar savings in ₹/yr and trees equivalent), interactive custom Goals, CSV/JSON report export, and category breakdowns.

### 3. 📈 Predictive Carbon Analytics
See where your habits are heading before the month ends. The analytics section combines platform-wide community impact stats with a **6-month Future Impact Forecast** powered by linear regression, showing how steady lifestyle improvements lower future emissions over time.

### 4. 📸 EcoSnap Streaks & Challenges
Build lasting daily habits through photo-verified check-ins across four everyday action categories: **Zero Single-Use Plastic** (steel bottle, reusable bag), **Green Mobility / Commute** (cycling, metro, walking), **Zero Food Waste / Eco Meal**, and **Power Saving & Nature Care** (daylight work, AC at 24°C, watering plants). Users can capture photos with a live webcam, upload images, or test with sample snapshots to earn **+50 EcoPoints**, save their streak history in an EcoSnap Timeline Gallery, protect streaks with freezes, and join challenges like *Plastic-Free Week*, *Zero Food Waste Sprint*, and *Energy Saver Challenge*.

Reaching streak milestones unlocks a four-tier reward ladder: **Bronze Eco Spark** (7 days), **Silver Planet Guardian** (30 days), **Gold Nature Blazer** (60 days), and **100-Day Grand Earth Champion**, which awards a live indoor plant and a GPS-certified tree planted in the user's name.

### 5. 🤖 AI EcoAdvisor (Chat & Voice)
Get practical, friend-like sustainability advice on topics like lowering AC electricity bills, saving petrol, evaluating rooftop solar, or cutting food waste. Powered by **Google Gemini**, the advisor provides detailed multi-paragraph explanations covering the root cause, estimated rupee and CO₂ savings, and links to relevant platform tools.

The advisor supports **English**, **Telugu**, and **Telugish** (Telugu typed in English letters). Users can type or tap the microphone to speak naturally (transcribed via Gemini speech-to-text) and listen to responses spoken aloud with an animated waveform through **Murf AI** Indian English and Telugu voices.

### 6. 📚 Eco Learning Hub
Build climate awareness through a searchable, category-filtered library of practical guides covering household net-zero frameworks, zero-waste swaps, Scope 1/2/3 emissions, and landfill methane. Every guide comes with a 60-second quick summary, an actionable checklist, bookmarking, and an interactive quiz.

### 7. 🌐 Carbon Comparison
Put your numbers into perspective by comparing your monthly and annual footprint against averages across India, the European Union, the United States, the Global average, and the Paris Agreement sustainability target.

### 8. 🌱 Carbon Offsets
Explore curated environmental restoration initiatives—including reforestation, wind energy farms, rural solar projects, and ocean cleanup efforts—to see how unavoidable emissions can be balanced through verified offset programs.

### 9. 🔐 Production Login-First Auth & Progressive Web App
Create an account or sign in securely with **FastAPI + SQLite authentication** (salted PBKDF2-HMAC-SHA256 password hashing and signed session tokens) with protected routes across the app, plus Progressive Web App (PWA) support for desktop and mobile installation.

---

## 🏗️ How It Works (Architecture)

GreenPulse AI runs on a decoupled client-server architecture where the **React + Vite** frontend communicates over HTTPS with the **FastAPI** backend. Authentication, footprint calculations, benchmarking comparisons, and linear-regression emission forecasts execute inside FastAPI endpoints, while conversational eco-advice (with strict sustainability guardrails), Vision verification, bill OCR, and voice transcription are routed to **Google Gemini** and spoken audio is synthesized by **Murf AI (`FALCON-2.1`)** with caching for fast playback.

---

## 🛠️ Technology Stack

The frontend is built with **React 18**, **Vite**, **Tailwind CSS**, **Framer Motion**, and **Recharts**, deployed on **Vercel**. The backend API is powered by **Python (FastAPI)**, **Pydantic**, **SQLite (PBKDF2 Auth)**, **Google Gemini**, and **Murf AI (`FALCON-2.1`)**, deployed via Docker on **Render**.

---

## 🚀 Getting Started (GitHub & Local Setup)

### 1. Clone the Repository
```bash
git clone https://github.com/Poojareddy327/greenpulse-ai.git
cd greenpulse-ai
```

### 2. Start the Backend Server
Navigate into the `backend` folder, install Python dependencies, configure your API keys in `.env`, and run FastAPI:

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Add your GEMINI_API_KEY and MURF_API_KEY inside backend/.env
uvicorn main:app --reload --port 8000
```

Once running, the API is available at `http://localhost:8000` (interactive Swagger docs at `http://localhost:8000/docs`).

### 3. Start the Frontend Application
Open a new terminal in the `frontend` folder, install packages, and start Vite:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser to use GreenPulse AI locally.

---

## 🧪 Testing & Quality

GreenPulse AI includes automated unit tests, linting, and formatting checks across both halves of the stack. In `frontend`, run `npm run test:run` for Vitest component and utility tests or `npm run validate` to run ESLint, Prettier, and tests together. In `backend`, run `pytest` to verify API health, impact calculations, predictions, and benchmarking endpoints.

---

## 🔒 Security & Privacy

API keys (`GEMINI_API_KEY` and `MURF_API_KEY`) are stored strictly in backend environment variables and are never exposed to the browser or committed to Git. The backend also enforces CORS origin allowlisting, Pydantic input validation, security headers, and per-IP rate limiting.

---

## 🤝 Contributing

Contributions are welcome. Fork the repository on GitHub, create a feature branch (`git checkout -b feature/your-idea`), commit your changes cleanly, and open a Pull Request for review.

---

## 👩‍💻 Author & License

Created by **Nalla Poojitha Reddy** ([GitHub](https://github.com/Poojareddy327)) • Released under the **MIT License** ([LICENSE](./LICENSE)).
