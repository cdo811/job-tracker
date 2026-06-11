const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const db = require('./database');

const PORT = 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

// Helper to send JSON responses
function sendJSON(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

// Helper to serve static files
function serveStaticFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.ico': 'image/x-icon',
    '.svg': 'image/svg+xml'
  };

  const contentType = mimeTypes[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end(`Server Error: ${err.code}`);
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
}

// Helper to parse JSON body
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

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;
  const method = req.method;

  try {
    // API Routes
    if (pathname.startsWith('/api/')) {
      // GET /api/readme - Serve the README.md content
      if (pathname === '/api/readme' && method === 'GET') {
        const readmePath = path.join(__dirname, 'README.md');
        fs.readFile(readmePath, 'utf8', (err, content) => {
          if (err) {
            return sendJSON(res, 500, { error: 'Failed to read README.md' });
          }
          return sendJSON(res, 200, { content });
        });
        return;
      }

      // GET /api/jobs - List all jobs along with steps
      if (pathname === '/api/jobs' && method === 'GET') {
        const jobs = db.getJobs();
        // Attach steps to each job
        for (const job of jobs) {
          job.steps = db.getStepsForJob(job.id);
        }
        return sendJSON(res, 200, jobs);
      }

      // POST /api/jobs - Create a job
      if (pathname === '/api/jobs' && method === 'POST') {
        const body = await parseJSONBody(req);
        if (!body.position_name || !body.company) {
          return sendJSON(res, 400, { error: 'position_name and company are required' });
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
        return sendJSON(res, 201, { id: jobId, message: 'Job created successfully' });
      }

      // PUT /api/jobs/:id - Update a job
      const jobMatch = pathname.match(/^\/api\/jobs\/(\d+)$/);
      if (jobMatch && method === 'PUT') {
        const jobId = parseInt(jobMatch[1], 10);
        const body = await parseJSONBody(req);
        if (!body.position_name || !body.company) {
          return sendJSON(res, 400, { error: 'position_name and company are required' });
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
        return sendJSON(res, 200, { message: 'Job updated successfully' });
      }

      // DELETE /api/jobs/:id - Delete a job
      if (jobMatch && method === 'DELETE') {
        const jobId = parseInt(jobMatch[1], 10);
        db.deleteJob(jobId);
        return sendJSON(res, 200, { message: 'Job deleted successfully' });
      }

      // POST /api/steps - Add a step
      if (pathname === '/api/steps' && method === 'POST') {
        const body = await parseJSONBody(req);
        if (!body.job_id || !body.step_name) {
          return sendJSON(res, 400, { error: 'job_id and step_name are required' });
        }
        const stepId = db.addStep({
          job_id: parseInt(body.job_id, 10),
          step_name: body.step_name,
          status: body.status || 'Pending',
          feedback: body.feedback || '',
          step_date: body.step_date || ''
        });
        return sendJSON(res, 201, { id: stepId, message: 'Step added successfully' });
      }

      // PUT /api/steps/:id - Update a step
      const stepMatch = pathname.match(/^\/api\/steps\/(\d+)$/);
      if (stepMatch && method === 'PUT') {
        const stepId = parseInt(stepMatch[1], 10);
        const body = await parseJSONBody(req);
        if (!body.step_name) {
          return sendJSON(res, 400, { error: 'step_name is required' });
        }
        db.updateStep(stepId, {
          step_name: body.step_name,
          status: body.status || 'Pending',
          feedback: body.feedback || '',
          step_date: body.step_date || ''
        });
        return sendJSON(res, 200, { message: 'Step updated successfully' });
      }

      // DELETE /api/steps/:id - Delete a step
      if (stepMatch && method === 'DELETE') {
        const stepId = parseInt(stepMatch[1], 10);
        db.deleteStep(stepId);
        return sendJSON(res, 200, { message: 'Step deleted successfully' });
      }

      return sendJSON(res, 404, { error: 'API Endpoint not found' });
    }

    // Static Files Routes
    let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);
    
    // Safety check to prevent directory traversal
    if (!filePath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      return res.end('Access Denied');
    }

    serveStaticFile(res, filePath);

  } catch (err) {
    console.error('Request processing error:', err);
    sendJSON(res, 500, { error: 'Internal Server Error', details: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
