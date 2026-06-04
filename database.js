const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');

const dbPath = path.join(__dirname, 'jobs.sqlite');
const db = new DatabaseSync(dbPath);

// Enable foreign key support
db.exec('PRAGMA foreign_keys = ON;');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    position_name TEXT NOT NULL,
    company TEXT NOT NULL,
    source TEXT,
    status TEXT NOT NULL,
    application_date TEXT,
    expiration_date TEXT,
    feedback TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS job_steps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id INTEGER NOT NULL,
    step_name TEXT NOT NULL,
    status TEXT NOT NULL,
    feedback TEXT,
    step_date TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
  );
`);

module.exports = {
  db,
  
  // Job Operations
  getJobs() {
    const stmt = db.prepare('SELECT * FROM jobs ORDER BY created_at DESC');
    return stmt.all();
  },

  getJob(id) {
    const stmt = db.prepare('SELECT * FROM jobs WHERE id = ?');
    return stmt.get(id);
  },

  createJob({ position_name, company, source, status, application_date, expiration_date, feedback }) {
    const stmt = db.prepare(`
      INSERT INTO jobs (position_name, company, source, status, application_date, expiration_date, feedback)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(position_name, company, source, status, application_date, expiration_date, feedback);
    return result.lastInsertRowid;
  },

  updateJob(id, { position_name, company, source, status, application_date, expiration_date, feedback }) {
    const stmt = db.prepare(`
      UPDATE jobs 
      SET position_name = ?, company = ?, source = ?, status = ?, application_date = ?, expiration_date = ?, feedback = ?
      WHERE id = ?
    `);
    stmt.run(position_name, company, source, status, application_date, expiration_date, feedback, id);
  },

  deleteJob(id) {
    const stmt = db.prepare('DELETE FROM jobs WHERE id = ?');
    stmt.run(id);
  },

  // Step Operations
  getStepsForJob(jobId) {
    const stmt = db.prepare('SELECT * FROM job_steps WHERE job_id = ? ORDER BY step_date ASC, created_at ASC');
    return stmt.all(jobId);
  },

  addStep({ job_id, step_name, status, feedback, step_date }) {
    const stmt = db.prepare(`
      INSERT INTO job_steps (job_id, step_name, status, feedback, step_date)
      VALUES (?, ?, ?, ?, ?)
    `);
    const result = stmt.run(job_id, step_name, status, feedback, step_date);
    return result.lastInsertRowid;
  },

  updateStep(id, { step_name, status, feedback, step_date }) {
    const stmt = db.prepare(`
      UPDATE job_steps
      SET step_name = ?, status = ?, feedback = ?, step_date = ?
      WHERE id = ?
    `);
    stmt.run(step_name, status, feedback, step_date, id);
  },

  deleteStep(id) {
    const stmt = db.prepare('DELETE FROM job_steps WHERE id = ?');
    stmt.run(id);
  }
};
