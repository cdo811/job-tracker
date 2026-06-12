# CareerPath - Premium Job Application Tracker & Career Dashboard

CareerPath is a modern, high-performance, and visually stunning local web application designed to help job seekers organize, track, and optimize their job search journey. Built with a premium dark-themed glassmorphism aesthetic, it integrates job tracking with an interactive timeline/pipeline manager and real-time visualization of your application statuses.

---

## 🚀 Key Features

- **Premium Interface**: A modern, glassmorphic dark-mode UI designed for high readability and premium feel.
- **Job Tracker Grid**: Easily track job title, company name, referral/job board source, application date, and expiration details.
- **Interactive Column Sorting**:
  - Click on column headers (e.g. Position Name, Company, Applied, Expires, Feedback) to sort items in ascending or descending mode instantly.
  - Active headers display rotated SVG sort indicators.
  - Empty or null values (like blank feedback or missing dates) are automatically pinned to the bottom of the list in both sorting directions.
- **Dashboard Tab Navigation**:
  - **Applications**: Main tracking table, search, filters, and status distribution pie chart.
  - **Summary**: Grouped view compiling total job counts and status breakdowns for key dimensions.
- **Summary Grouping & Drill-Downs**:
  - Toggle summary groupings between **Company** and **Source** via a dropdown selector.
  - Click "View Jobs" on a summary card to drill down: dynamically switches to the Applications tab and pre-fills the search filter.
  - Automatically cleanses data by consolidating whitespace and case-insensitive duplicates (e.g. merging `GetonBoard` and `GetOnBoard`, or `LinkedIn` and `Linkedin`) into single rows with summed totals.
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
├── routes.js            # Backend REST API router and route controller
├── server.js            # Node.js server starting point and static file server
└── public/              # Client-side files
    ├── api.js           # Encapsulated frontend API client layer
    ├── app.css          # Core styles, glassmorphic effects, and transitions
    ├── app.js           # Client UI state management, chart renderer, and events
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

## 💻 Code Architecture & Modular Design

To maintain a clean separation of concerns, CareerPath uses a modularized codebase splitting logic into distinct presentation, service, and routing files:

### 📡 Client-Side: `public/api.js`
All interactions with the backend routes are encapsulated inside the `ApiClient` namespace. This keeps the application UI presentation layer (`app.js`) decoupled from HTTP communication details.

Example Usage:
```javascript
// Fetch all job data
const jobs = await ApiClient.getJobs();

// Save new job application details
await ApiClient.saveJob({
  position_name: 'Staff Engineer',
  company: 'CareerPath LLC',
  status: 'Interested'
});
```

### 🔀 Server-Side: `routes.js`
All backend routing and endpoint controllers are housed in `routes.js`. The entry-point `server.js` simply handles the HTTP listener and serves static client-side files, passing `/api` requests to the route controller.

Example Integration in `server.js`:
```javascript
const { handleAPIRoute } = require('./routes');

const server = http.createServer(async (req, res) => {
  // Pass matching requests to the route controller
  const apiHandled = await handleAPIRoute(req, res, pathname, method);
  if (apiHandled) return;
  
  // Otherwise, serve static files...
});
```

---

## 🎨 UI Aesthetics Guide

- **Theme Colors**: Rich slate dark colors (`#0a0d1a`, `#12162b`) with vibrant neon accents (`#8b5cf6` violet, `#06b6d4` cyan).
- **Glassmorphism**: Backdrops use `backdrop-filter: blur(12px)` and a subtle `rgba(255, 255, 255, 0.03)` white transparency layer to offer a high-fidelity glass-like feel.
- **Responsiveness**: The grid system transitions smoothly from a dual-pane setup to a single-column layout on smaller screens.
