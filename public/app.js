// State management
let jobsState = [];
let activeFilter = 'all';
let searchQuery = '';
let activeJobIdForSteps = null;

// DOM Elements
const jobsContainer = document.getElementById('jobs-container');
const searchInput = document.getElementById('search-input');
const statusFilter = document.getElementById('status-filter');

// Stats DOM Elements
const statApplied = document.getElementById('stat-applied');
const statInterviewing = document.getElementById('stat-interviewing');
const statOffers = document.getElementById('stat-offers');
const statTotal = document.getElementById('stat-total');

// Modals DOM Elements
const jobModal = document.getElementById('job-modal');
const jobForm = document.getElementById('job-form');
const jobModalTitle = document.getElementById('job-modal-title');

const stepModal = document.getElementById('step-modal');
const stepForm = document.getElementById('step-form');
const stepModalTitle = document.getElementById('step-modal-title');

const stepsViewModal = document.getElementById('steps-view-modal');
const stepsTimelineContainer = document.getElementById('steps-timeline-container');
const stepsViewJobTitle = document.getElementById('steps-view-job-title');
const stepsViewJobCompany = document.getElementById('steps-view-job-company');

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
  fetchJobs();
  setupEventListeners();
});

// Event Listeners Setup
function setupEventListeners() {
  // Search and filter
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.toLowerCase();
    renderJobs();
  });

  statusFilter.addEventListener('change', (e) => {
    activeFilter = e.target.value;
    renderJobs();
  });

  // Stats Card Quick Filter
  document.querySelectorAll('.stat-card').forEach(card => {
    card.addEventListener('click', () => {
      const status = card.getAttribute('data-status');
      statusFilter.value = status;
      activeFilter = status;
      renderJobs();
    });
  });

  // Job Modal Trigger
  document.getElementById('btn-add-job').addEventListener('click', () => {
    openJobModal();
  });

  // Modal Cancel/Close actions
  document.getElementById('job-modal-close').addEventListener('click', closeJobModal);
  document.getElementById('job-modal-cancel').addEventListener('click', closeJobModal);
  document.getElementById('step-modal-close').addEventListener('click', closeStepModal);
  document.getElementById('step-modal-cancel').addEventListener('click', closeStepModal);
  
  document.getElementById('steps-view-close').addEventListener('click', closeStepsViewModal);
  document.getElementById('steps-view-close-btn').addEventListener('click', closeStepsViewModal);

  document.getElementById('btn-add-step-from-view').addEventListener('click', () => {
    if (activeJobIdForSteps) {
      openStepModal(activeJobIdForSteps);
    }
  });

  // Form Submissions
  jobForm.addEventListener('submit', handleJobSubmit);
  stepForm.addEventListener('submit', handleStepSubmit);

  // Auto-calculate expiration date
  document.getElementById('job-app-date').addEventListener('change', () => {
    if (!document.getElementById('job-id').value) {
      updateDefaultExpirationDate();
    }
  });

  // Close modals when clicking overlay
  window.addEventListener('click', (e) => {
    if (e.target === jobModal) closeJobModal();
    if (e.target === stepModal) closeStepModal();
    if (e.target === stepsViewModal) closeStepsViewModal();
  });
}

// API Functions
async function fetchJobs() {
  try {
    const res = await fetch('/api/jobs');
    if (!res.ok) throw new Error('Failed to fetch jobs');
    jobsState = await res.json();
    calculateStats();
    renderJobs();
  } catch (err) {
    console.error('Error fetching jobs:', err);
  }
}

// Stats Calculation
function calculateStats() {
  const total = jobsState.length;
  const applied = jobsState.filter(j => j.status === 'Applied').length;
  const interviewing = jobsState.filter(j => j.status === 'Interviewing').length;
  const offers = jobsState.filter(j => j.status === 'Offer Received').length;

  statTotal.textContent = total;
  statApplied.textContent = applied;
  statInterviewing.textContent = interviewing;
  statOffers.textContent = offers;
}

// Open/Close Modals
function openJobModal(job = null) {
  if (job) {
    jobModalTitle.textContent = 'Edit Job Position';
    document.getElementById('job-id').value = job.id;
    document.getElementById('job-position').value = job.position_name;
    document.getElementById('job-company').value = job.company;
    document.getElementById('job-source').value = job.source || '';
    document.getElementById('job-status').value = job.status;
    document.getElementById('job-app-date').value = job.application_date || '';
    document.getElementById('job-exp-date').value = job.expiration_date || '';
    document.getElementById('job-feedback').value = job.feedback || '';
  } else {
    jobModalTitle.textContent = 'Track New Position';
    jobForm.reset();
    document.getElementById('job-id').value = '';
    // Set default application date to today
    document.getElementById('job-app-date').value = new Date().toISOString().split('T')[0];
    updateDefaultExpirationDate();
  }
  jobModal.classList.add('active');
}

function updateDefaultExpirationDate() {
  const appDateVal = document.getElementById('job-app-date').value;
  if (appDateVal) {
    const appDate = new Date(appDateVal + 'T12:00:00');
    appDate.setDate(appDate.getDate() + 14);
    document.getElementById('job-exp-date').value = appDate.toISOString().split('T')[0];
  }
}

function closeJobModal() {
  jobModal.classList.remove('active');
}

function openStepModal(jobId, step = null) {
  document.getElementById('step-job-id').value = jobId;
  if (step) {
    stepModalTitle.textContent = 'Edit Step Details';
    document.getElementById('step-id').value = step.id;
    document.getElementById('step-name').value = step.step_name;
    document.getElementById('step-status').value = step.status;
    document.getElementById('step-date').value = step.step_date || '';
    document.getElementById('step-feedback').value = step.feedback || '';
  } else {
    stepModalTitle.textContent = 'Add Step to Process';
    stepForm.reset();
    document.getElementById('step-id').value = '';
    document.getElementById('step-date').value = new Date().toISOString().split('T')[0];
  }
  stepModal.classList.add('active');
}

function closeStepModal() {
  stepModal.classList.remove('active');
}

// Steps View Modal (Pipeline list)
function openStepsViewModal(jobId) {
  const job = jobsState.find(j => j.id === jobId);
  if (!job) return;

  activeJobIdForSteps = jobId;
  stepsViewJobTitle.textContent = job.position_name;
  stepsViewJobCompany.textContent = `at ${job.company}`;

  renderStepsTimeline(job);
  stepsViewModal.classList.add('active');
}

function closeStepsViewModal() {
  stepsViewModal.classList.remove('active');
  activeJobIdForSteps = null;
}

// Form Handlers
async function handleJobSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('job-id').value;
  const payload = {
    position_name: document.getElementById('job-position').value,
    company: document.getElementById('job-company').value,
    source: document.getElementById('job-source').value,
    status: document.getElementById('job-status').value,
    application_date: document.getElementById('job-app-date').value,
    expiration_date: document.getElementById('job-exp-date').value,
    feedback: document.getElementById('job-feedback').value
  };

  try {
    let url = '/api/jobs';
    let method = 'POST';
    if (id) {
      url = `/api/jobs/${id}`;
      method = 'PUT';
    }

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) throw new Error('Failed to save job');
    
    closeJobModal();
    fetchJobs();
  } catch (err) {
    alert(err.message);
  }
}

async function handleStepSubmit(e) {
  e.preventDefault();
  const jobId = document.getElementById('step-job-id').value;
  const id = document.getElementById('step-id').value;
  const payload = {
    job_id: jobId,
    step_name: document.getElementById('step-name').value,
    status: document.getElementById('step-status').value,
    step_date: document.getElementById('step-date').value,
    feedback: document.getElementById('step-feedback').value
  };

  try {
    let url = '/api/steps';
    let method = 'POST';
    if (id) {
      url = `/api/steps/${id}`;
      method = 'PUT';
    }

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) throw new Error('Failed to save step');

    closeStepModal();
    fetchJobs();
    
    // Refresh timeline list modal
    if (activeJobIdForSteps) {
      setTimeout(() => {
        openStepsViewModal(parseInt(jobId, 10));
      }, 100);
    }
  } catch (err) {
    alert(err.message);
  }
}

// Operations
async function deleteJob(id) {
  if (!confirm('Are you sure you want to delete this job application and all its steps?')) return;
  try {
    const res = await fetch(`/api/jobs/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete job');
    fetchJobs();
  } catch (err) {
    alert(err.message);
  }
}

async function deleteStep(jobId, stepId) {
  if (!confirm('Are you sure you want to delete this process step?')) return;
  try {
    const res = await fetch(`/api/steps/${stepId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete step');
    fetchJobs();
    
    // Refresh timeline list modal
    if (activeJobIdForSteps) {
      setTimeout(() => {
        openStepsViewModal(jobId);
      }, 100);
    }
  } catch (err) {
    alert(err.message);
  }
}

// Format Dates helper
const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
};

// Render Pipeline Timeline Steps inside steps-view-modal
function renderStepsTimeline(job) {
  stepsTimelineContainer.innerHTML = '';
  
  if (!job.steps || job.steps.length === 0) {
    stepsTimelineContainer.innerHTML = `<p class="text-muted" style="font-size: 0.95rem; font-style: italic; padding: 2rem 0; text-align: center;">No steps recorded yet. Click "Add Step" to document the pipeline process!</p>`;
    return;
  }

  const timeline = document.createElement('div');
  timeline.className = 'timeline';
  
  timeline.innerHTML = job.steps.map(step => `
    <div class="timeline-item" data-status="${step.status}">
      <div class="timeline-dot"></div>
      <div class="timeline-content">
        <div class="timeline-header-row">
          <span class="timeline-title">${escapeHTML(step.step_name)}</span>
          <div>
            <span class="badge badge-step-${step.status.toLowerCase()}">${step.status}</span>
            <span class="timeline-date">${formatDate(step.step_date)}</span>
          </div>
        </div>
        ${step.feedback ? `<p class="step-feedback">${escapeHTML(step.feedback)}</p>` : ''}
        <div class="timeline-actions">
          <button class="btn-icon btn-edit-step" data-step-id="${step.id}" title="Edit Step">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="icon-inline">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
          </button>
          <button class="btn-icon btn-icon-danger btn-delete-step" data-step-id="${step.id}" title="Delete Step">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="icon-inline">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      </div>
    </div>
  `).join('');

  // Event handlers inside timeline
  timeline.querySelectorAll('.btn-edit-step').forEach(btn => {
    btn.addEventListener('click', () => {
      const stepId = parseInt(btn.getAttribute('data-step-id'), 10);
      const step = job.steps.find(s => s.id === stepId);
      openStepModal(job.id, step);
    });
  });

  timeline.querySelectorAll('.btn-delete-step').forEach(btn => {
    btn.addEventListener('click', () => {
      const stepId = parseInt(btn.getAttribute('data-step-id'), 10);
      deleteStep(job.id, stepId);
    });
  });

  stepsTimelineContainer.appendChild(timeline);
}

// Render Job Rows
function renderJobs() {
  jobsContainer.innerHTML = '';
  
  // Filter jobs
  const filteredJobs = jobsState.filter(job => {
    const matchesStatus = activeFilter === 'all' || job.status === activeFilter;
    const matchesSearch = !searchQuery || 
      job.position_name.toLowerCase().includes(searchQuery) ||
      job.company.toLowerCase().includes(searchQuery) ||
      (job.source && job.source.toLowerCase().includes(searchQuery));
    return matchesStatus && matchesSearch;
  });

  if (filteredJobs.length === 0) {
    jobsContainer.innerHTML = `
      <tr>
        <td colspan="8" class="no-data-cell">
          <div class="no-data">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="no-data-icon">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="8" y1="12" x2="16" y2="12"></line>
            </svg>
            <p>No job processes match your search or filters.</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  filteredJobs.forEach(job => {
    const tr = document.createElement('tr');
    tr.id = `job-row-${job.id}`;

    const sourceHTML = job.source 
      ? `<span class="job-source">${escapeHTML(job.source)}</span>`
      : `<span class="text-muted" style="font-size: 0.8rem;">-</span>`;

    const feedbackHTML = job.feedback 
      ? `<div class="truncate-text" title="Hover to view full notes: \n${escapeHTML(job.feedback)}">${escapeHTML(job.feedback)}</div>`
      : `<span class="text-muted" style="font-size: 0.85rem; font-style: italic;">No feedback</span>`;

    tr.innerHTML = `
      <td style="font-weight: 600; color: #fff;">${escapeHTML(job.position_name)}</td>
      <td>
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <span class="company-dot"></span>
          <span>${escapeHTML(job.company)}</span>
        </div>
      </td>
      <td>${sourceHTML}</td>
      <td><span class="badge badge-${job.status.toLowerCase().replace(' ', '')}">${job.status}</span></td>
      <td>${formatDate(job.application_date)}</td>
      <td>${formatDate(job.expiration_date)}</td>
      <td>${feedbackHTML}</td>
      <td class="actions-td">
        <div class="actions-wrapper">
          <button class="btn btn-secondary btn-view-steps" style="padding: 0.35rem 0.65rem; font-size: 0.75rem;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="icon-inline" style="color: var(--accent-cyan)">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
            </svg>
            Pipeline (${job.steps ? job.steps.length : 0})
          </button>
          <button class="btn btn-secondary btn-edit-job" style="padding: 0.35rem 0.65rem; font-size: 0.75rem;">Edit</button>
          <button class="btn btn-danger btn-delete-job" style="padding: 0.35rem 0.65rem; font-size: 0.75rem; background: rgba(239, 68, 68, 0.1);">Delete</button>
        </div>
      </td>
    `;

    // Hook listeners
    tr.querySelector('.btn-view-steps').addEventListener('click', () => {
      openStepsViewModal(job.id);
    });

    tr.querySelector('.btn-edit-job').addEventListener('click', () => {
      openJobModal(job);
    });

    tr.querySelector('.btn-delete-job').addEventListener('click', () => {
      deleteJob(job.id);
    });

    jobsContainer.appendChild(tr);
  });
}

// Utility function to escape HTML to prevent XSS
function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
