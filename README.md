# CareerPath - Premium Job Application Tracker & Career Dashboard

CareerPath is a modern, high-performance, and visually stunning local web application designed to help job seekers organize, track, and optimize their job search journey. Built with a premium dark-themed glassmorphism aesthetic, it integrates job tracking with an interactive timeline/pipeline manager and real-time visualization of your application statuses.

---

## 🚀 Key Features

- **Premium Interface**: A modern, glassmorphic dark-mode UI designed for high readability and premium feel.
- **Job Tracker Grid**: Easily track job title, company name, referral/job board source, application date, and expiration details.
- **Dynamic Application Expiration Counter**:
  - Automatically calculates default job posting expiration dates (14 days from application).
  - Dynamically displays time remaining (e.g., `5 days left`, `Expired 2 days ago`, `Today`).
- **Interactive Step-by-Step Pipeline**:
  - Add, edit, and document interview rounds, coding challenges, and HR calls.
  - Visual status badges for steps (`Pending`, `Passed`, `Failed`, `Completed`).
  - Keeps chronological logs of feedback for every step of a specific job application.
- **Real-Time Data Analytics**:
  - An interactive status distribution pie chart (rendered using Chart.js & DataLabels plugin).
  - Instant updates to stats and totals when items are added, edited, or deleted.
- **Search & Filter Systems**:
  - Instant text-search against positions, companies, or application sources.
  - Dropdown filter to narrow down by active status (`Interested`, `Applied`, `Interviewing`, `Offer Received`, `Rejected`, `Expired`).

---

## 🛠️ Tech Stack

- **Frontend**:
  - Vanilla HTML5 (semantic layout)
  - Vanilla CSS3 (custom CSS custom properties, glassmorphism filters, responsive flex/grid layout)
  - Vanilla JavaScript (ES6+ async/await, modern state management, fetch API integration)
  - Chart.js (with ChartDataLabels plugin)
  - Google Fonts (Outfit & Inter)
- **Backend & Database**:
  - Node.js (v20+ native HTTP server implementation)
  - SQLite (leveraging Node's native high-performance `node:sqlite` DatabaseSync module)

---

## 📁 Project Structure

```text
job-tracker/
├── database.js          # SQLite Database configuration & synchronous operations
├── jobs.sqlite          # SQLite database storage file (auto-generated)
├── package.json         # Project manifests and startup scripts
├── server.js            # Node.js server routing static files & API requests
└── public/              # Client-side files
    ├── app.css          # Core styles, glassmorphic effects, and transitions
    ├── app.js           # Client state management, API integration, and rendering
    └── index.html       # Single Page Application main entry point
```

---

## 🏁 Getting Started

### Prerequisites

Ensure you have **Node.js** installed (version 20 or newer, as it uses the native `node:sqlite` DatabaseSync API).

### Installation & Run

1. Clone or download the repository files:
   ```bash
   cd job-tracker
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the application in development mode (with hot reloading enabled via `--watch` flag):
   ```bash
   npm run dev
   ```

   Alternatively, start the server in production mode:
   ```bash
   npm start
   ```

4. Open your web browser and navigate to:
   ```text
   http://localhost:3000
   ```

---

## 🖥️ API Endpoints Reference

The backend exposes a RESTful JSON API under the `/api` namespace:

### Jobs
- `GET /api/jobs` - Retrieves all tracked job applications including their pipeline steps.
- `POST /api/jobs` - Adds a new job application.
- `PUT /api/jobs/:id` - Updates an existing job application.
- `DELETE /api/jobs/:id` - Deletes a job application and its related pipeline steps.

### Pipeline Steps
- `POST /api/steps` - Adds a new pipeline step to a job.
- `PUT /api/steps/:id` - Updates a pipeline step's details.
- `DELETE /api/steps/:id` - Deletes a pipeline step.

---

## 🎨 UI Aesthetics Guide

- **Theme Colors**: Rich slate dark colors (`#0a0d1a`, `#12162b`) with vibrant neon accents (`#8b5cf6` violet, `#06b6d4` cyan).
- **Glassmorphism**: Backdrops use `backdrop-filter: blur(12px)` and a subtle `rgba(255, 255, 255, 0.03)` white transparency layer to offer a high-fidelity glass-like feel.
- **Responsiveness**: The grid system transitions smoothly from a dual-pane setup to a single-column layout on smaller screens.
