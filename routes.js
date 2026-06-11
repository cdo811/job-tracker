const fs = require('node:fs');
const path = require('node:path');
const db = require('./database');

/**
 * Helper to send standardized JSON responses.
 * @param {http.ServerResponse} res - Node HTTP response object.
 * @param {number} status - HTTP status code.
 * @param {Object} data - Response payload to convert to JSON.
 */
function sendJSON(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

/**
 * Helper to parse the JSON body of an incoming HTTP request.
 * @param {http.IncomingMessage} req - Node HTTP request object.
 * @returns {Promise<Object>} A promise resolving to the parsed JSON body.
 */
function parseJSONBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
  });
}

/**
 * Backend API Router for CareerPath Job Tracker.
 * Processes requests matching the '/api/' namespace.
 * 
 * Documentation & Endpoints:
 * - GET /api/readme        : Fetches the Markdown contents of the root README.md
 * - GET /api/jobs          : Lists all job applications with their timeline process steps
 * - POST /api/jobs         : Creates a new job application (requires position_name, company)
 * - PUT /api/jobs/:id      : Updates a job application details (requires position_name, company)
 * - DELETE /api/jobs/:id   : Deletes a job application and cascade deletes its steps
 * - POST /api/steps        : Adds a new step to a job application (requires job_id, step_name)
 * - PUT /api/steps/:id     : Updates details of a pipeline step (requires step_name)
 * - DELETE /api/steps/:id  : Deletes a specific step
 * 
 * @async
 * @param {http.IncomingMessage} req - Incoming request object.
 * @param {http.ServerResponse} res - Outgoing response object.
 * @param {string} pathname - Parsed URL pathname.
 * @param {string} method - HTTP request method (GET, POST, PUT, DELETE).
 * @returns {Promise<boolean>} True if the request was handled, false otherwise.
 */
async function handleAPIRoute(req, res, pathname, method) {
  if (!pathname.startsWith('/api/')) {
    return false;
  }

  // GET /api/readme - Serve the README.md content
  if (pathname === '/api/readme' && method === 'GET') {
    const readmePath = path.join(__dirname, 'README.md');
    fs.readFile(readmePath, 'utf8', (err, content) => {
      if (err) {
        return sendJSON(res, 500, { error: 'Failed to read README.md' });
      }
      return sendJSON(res, 200, { content });
    });
    return true;
  }

  // GET /api/jobs - List all jobs along with steps
  if (pathname === '/api/jobs' && method === 'GET') {
    const jobs = db.getJobs();
    // Attach steps to each job
    for (const job of jobs) {
      job.steps = db.getStepsForJob(job.id);
    }
    sendJSON(res, 200, jobs);
    return true;
  }

  // POST /api/jobs - Create a job
  if (pathname === '/api/jobs' && method === 'POST') {
    const body = await parseJSONBody(req);
    if (!body.position_name || !body.company) {
      sendJSON(res, 400, { error: 'position_name and company are required' });
      return true;
    }
    const jobId = db.createJob({
      position_name: body.position_name,
      company: body.company,
      source: body.source || '',
      status: body.status || 'Interested',
      application_date: body.application_date || '',
      expiration_date: body.expiration_date || '',
      feedback: body.feedback || ''
    });
    sendJSON(res, 201, { id: jobId, message: 'Job created successfully' });
    return true;
  }

  // PUT /api/jobs/:id - Update a job
  const jobMatch = pathname.match(/^\/api\/jobs\/(\d+)$/);
  if (jobMatch && method === 'PUT') {
    const jobId = parseInt(jobMatch[1], 10);
    const body = await parseJSONBody(req);
    if (!body.position_name || !body.company) {
      sendJSON(res, 400, { error: 'position_name and company are required' });
      return true;
    }
    db.updateJob(jobId, {
      position_name: body.position_name,
      company: body.company,
      source: body.source || '',
      status: body.status || 'Interested',
      application_date: body.application_date || '',
      expiration_date: body.expiration_date || '',
      feedback: body.feedback || ''
    });
    sendJSON(res, 200, { message: 'Job updated successfully' });
    return true;
  }

  // DELETE /api/jobs/:id - Delete a job
  if (jobMatch && method === 'DELETE') {
    const jobId = parseInt(jobMatch[1], 10);
    db.deleteJob(jobId);
    sendJSON(res, 200, { message: 'Job deleted successfully' });
    return true;
  }

  // POST /api/steps - Add a step
  if (pathname === '/api/steps' && method === 'POST') {
    const body = await parseJSONBody(req);
    if (!body.job_id || !body.step_name) {
      sendJSON(res, 400, { error: 'job_id and step_name are required' });
      return true;
    }
    const stepId = db.addStep({
      job_id: parseInt(body.job_id, 10),
      step_name: body.step_name,
      status: body.status || 'Pending',
      feedback: body.feedback || '',
      step_date: body.step_date || ''
    });
    sendJSON(res, 201, { id: stepId, message: 'Step added successfully' });
    return true;
  }

  // PUT /api/steps/:id - Update a step
  const stepMatch = pathname.match(/^\/api\/steps\/(\d+)$/);
  if (stepMatch && method === 'PUT') {
    const stepId = parseInt(stepMatch[1], 10);
    const body = await parseJSONBody(req);
    if (!body.step_name) {
      sendJSON(res, 400, { error: 'step_name is required' });
      return true;
    }
    db.updateStep(stepId, {
      step_name: body.step_name,
      status: body.status || 'Pending',
      feedback: body.feedback || '',
      step_date: body.step_date || ''
    });
    sendJSON(res, 200, { message: 'Step updated successfully' });
    return true;
  }

  // DELETE /api/steps/:id - Delete a step
  if (stepMatch && method === 'DELETE') {
    const stepId = parseInt(stepMatch[1], 10);
    db.deleteStep(stepId);
    sendJSON(res, 200, { message: 'Step deleted successfully' });
    return true;
  }

  sendJSON(res, 404, { error: 'API Endpoint not found' });
  return true;
}

module.exports = {
  handleAPIRoute
};
