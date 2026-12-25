# KineticTwin Pro

**Your AI-Powered Personal Fitness Intelligence Platform**

A complete, responsive React + Vite + Tailwind CSS rebuild featuring on-device MediaPipe 33-landmark pose tracking, HTML5 Canvas skeleton overlay, joint-angle calculations (`Math.atan2`), voice & Web Audio feedback, Recharts analytics, Kinetic AI Coach chat interface, and full integration with the supplied KineticTwin backend API contract.

---

## Folder Structure

```text
kinetictwin-pro-app/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── .env.example
├── README.md
└── src/
    ├── assets/
    ├── components/
    │   ├── AppLayout.jsx
    │   ├── ChartCard.jsx
    │   ├── ChatMessage.jsx
    │   ├── Hero.jsx
    │   ├── HeroVisual.jsx
    │   ├── Logo.jsx
    │   ├── MetricCard.jsx
    │   ├── Navbar.jsx
    │   ├── Sidebar.jsx
    │   ├── StatePanel.jsx
    │   ├── WebcamPanel.jsx
    │   └── WorkoutCard.jsx
    ├── context/
    │   └── SettingsContext.jsx
    ├── hooks/
    │   ├── useBackendHealth.js
    │   ├── useFeedback.js
    │   └── useSessions.js
    ├── pages/
    │   ├── AIChat.jsx
    │   ├── Analytics.jsx
    │   ├── Dashboard.jsx
    │   ├── LandingPage.jsx
    │   ├── LiveWorkout.jsx
    │   ├── LoginPage.jsx
    │   ├── Settings.jsx
    │   ├── SignupPage.jsx
    │   ├── WorkoutHistory.jsx
    │   └── WorkoutReport.jsx
    ├── services/
    │   ├── api.js
    │   └── chatService.js
    ├── styles/
    │   └── index.css
    ├── utils/
    │   ├── exercises.js
    │   ├── formatters.js
    │   ├── poseMath.js
    │   └── repTracker.js
    ├── App.jsx
    └── main.jsx
```

---

## Setup & Run Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Update `VITE_API_BASE_URL` if your backend runs on a different URL:
   - Local default: `http://localhost:5050/api`
   - Production example: `https://<your-render-app>.onrender.com/api`

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Build for production:**
   ```bash
   npm run build
   npm run preview
   ```

---

## Backend API Contract

All requests live in `src/services/api.js`:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Returns `{ status: "ok" }` |
| `POST` | `/sessions` | Saves a real workout session |
| `GET` | `/sessions` | Fetches workout history |
| `GET` | `/sessions/:id/report` | Fetches detailed backend-calculated report |

### Items Pending Backend Confirmation

- **Exercise mismatch:** Initial UI requirements included **lunges**, whereas the backend enum currently allows `squat`, `pushup`, and `deadlift`. Lunges are visibly flagged as pending confirmation and blocked from submitting invalid enum values.
- **Kinetic AI Coach endpoint:** No AI chat route exists in the supplied backend contract. Set `VITE_AI_CHAT_ENDPOINT` in `.env` once a secure backend endpoint is deployed.
- **Authentication & profile persistence:** Login/Signup pages provide validated UI forms only, and Settings are stored locally in `localStorage`.
- **Contact form delivery:** Validated frontend-only until a contact endpoint is configured.

---

## Disclaimer

Posture alerts, joint-angle calculations, velocity estimates, and risk scores (`low`, `moderate`, `high`) are application-level heuristics based on 2D webcam landmarks. They are **not** medical diagnoses or clinically validated injury assessments.
