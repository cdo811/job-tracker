// State management
let jobsState = [];
let activeFilter = 'all';
let searchQuery = '';
let activeJobIdForSteps = null;
let currentSortColumn = null;
let currentSortDirection = 'asc';
let activeTab = 'applications';
let companySortColumn = 'company_name';
let companySortDirection = 'asc';
let currentGroupBy = 'company';

// DOM Elements
const jobsContainer = document.getElementById('jobs-container');
const searchInput = document.getElementById('search-input');
const statusFilter = document.getElementById('status-filter');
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

const readmeModal = document.getElementById('readme-modal');
const readmeContent = document.getElementById('readme-content');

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

  // Table column sorting headers
  const headers = document.querySelectorAll('.job-table th.sortable-header');
  headers.forEach(header => {
    header.addEventListener('click', () => {
      const col = header.getAttribute('data-sort');
      if (currentSortColumn === col) {
        currentSortDirection = currentSortDirection === 'asc' ? 'desc' : 'asc';
      } else {
        currentSortColumn = col;
        currentSortDirection = 'asc';
      }
      
      // Update UI classes on header cells
      headers.forEach(h => {
        h.classList.remove('asc', 'desc');
      });
      header.classList.add(currentSortDirection);
      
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

  document.getElementById('btn-view-readme').addEventListener('click', openReadmeModal);
  document.getElementById('readme-modal-close').addEventListener('click', closeReadmeModal);
  document.getElementById('readme-modal-close-btn').addEventListener('click', closeReadmeModal);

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

  // Tab navigation triggers
  document.getElementById('tab-applications').addEventListener('click', () => switchTab('applications'));
  document.getElementById('tab-companies').addEventListener('click', () => switchTab('companies'));

  // Group By selector trigger
  document.getElementById('group-by-selector').addEventListener('change', (e) => {
    currentGroupBy = e.target.value;
    renderCompanies();
  });

  // Table column sorting headers for companies
  const companyHeaders = document.querySelectorAll('.company-table th.company-sortable');
  companyHeaders.forEach(header => {
    header.addEventListener('click', () => {
      const col = header.getAttribute('data-sort');
      if (companySortColumn === col) {
        companySortDirection = companySortDirection === 'asc' ? 'desc' : 'asc';
      } else {
        companySortColumn = col;
        companySortDirection = 'asc';
      }
      
      // Update UI classes on company header cells
      companyHeaders.forEach(h => {
        h.classList.remove('asc', 'desc');
      });
      header.classList.add(companySortDirection);
      
      renderCompanies();
    });
  });

  // Close modals when clicking overlay
  window.addEventListener('click', (e) => {
    if (e.target === jobModal) closeJobModal();
    if (e.target === stepModal) closeStepModal();
    if (e.target === stepsViewModal) closeStepsViewModal();
    if (e.target === readmeModal) closeReadmeModal();
  });
}

// Chart.js instance variable
let statusChart = null;

// Chart status color configuration
const statusColors = {
  'Interested': { bg: 'rgba(148, 163, 184, 0.7)', border: '#94a3b8' },
  'Applied': { bg: 'rgba(59, 130, 246, 0.7)', border: '#3b82f6' },
  'Interviewing': { bg: 'rgba(139, 92, 246, 0.7)', border: '#8b5cf6' },
  'Offer Received': { bg: 'rgba(16, 185, 129, 0.7)', border: '#10b981' },
  'Rejected': { bg: 'rgba(239, 68, 68, 0.7)', border: '#ef4444' },
  'Expired': { bg: 'rgba(245, 158, 11, 0.7)', border: '#f59e0b' }
};

// API Functions
async function fetchJobs() {
  try {
    jobsState = await ApiClient.getJobs();
    updateChart();
    renderJobs();
    renderCompanies();
  } catch (err) {
    console.error('Error fetching jobs:', err);
  }
}

// Register Chart.js DataLabels plugin
Chart.register(ChartDataLabels);

// Stats Breakdown Pie Chart Update
function updateChart() {
  const total = jobsState.length;
  if (statTotal) {
    statTotal.textContent = total;
  }

  const counts = {};
  jobsState.forEach(job => {
    counts[job.status] = (counts[job.status] || 0) + 1;
  });

  const labels = [];
  const data = [];
  const backgroundColor = [];
  const borderColor = [];

  Object.keys(statusColors).forEach(status => {
    const count = counts[status] || 0;
    if (count > 0) {
      labels.push(status);
      data.push(count);
      backgroundColor.push(statusColors[status].bg);
      borderColor.push(statusColors[status].border);
    }
  });

  const ctx = document.getElementById('statusChart').getContext('2d');
  
  if (statusChart) {
    statusChart.destroy();
  }

  if (data.length === 0) {
    document.getElementById('statusChart').style.display = 'none';
    let placeholder = document.getElementById('chart-placeholder');
    if (!placeholder) {
      placeholder = document.createElement('div');
      placeholder.id = 'chart-placeholder';
      placeholder.className = 'text-muted';
      placeholder.style.cssText = 'display: flex; align-items: center; justify-content: center; height: 100%; font-style: italic;';
      placeholder.textContent = 'No data available';
      document.querySelector('.chart-wrapper').appendChild(placeholder);
    }
    placeholder.style.display = 'flex';
    return;
  }

  const placeholder = document.getElementById('chart-placeholder');
  if (placeholder) {
    placeholder.style.display = 'none';
  }
  document.getElementById('statusChart').style.display = 'block';

  statusChart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: backgroundColor,
        borderColor: borderColor,
        borderWidth: 1.5
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: '#94a3b8',
            font: {
              family: 'Outfit, Inter, sans-serif',
              size: 11
            },
            padding: 15,
            usePointStyle: true,
            pointStyle: 'circle'
          }
        },
        tooltip: {
          backgroundColor: '#12162b',
          titleColor: '#fff',
          bodyColor: '#94a3b8',
          borderColor: 'rgba(255, 255, 255, 0.08)',
          borderWidth: 1,
          padding: 10,
          displayColors: true,
          boxWidth: 8,
          boxHeight: 8,
          usePointStyle: true,
          callbacks: {
            label: function(context) {
              const label = context.label || '';
              const value = context.raw || 0;
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const percentage = Math.round((value / total) * 100);
              return ` ${label}: ${value} (${percentage}%)`;
            }
          }
        },
        datalabels: {
          color: '#fff',
          font: {
            family: 'Outfit, Inter, sans-serif',
            weight: 'bold',
            size: 11
          },
          formatter: (value, ctx) => {
            const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = Math.round((value / total) * 100);
            return `${value}\n(${percentage}%)`;
          },
          textAlign: 'center',
          anchor: 'center',
          align: 'center',
          textShadowColor: 'rgba(10, 13, 26, 0.9)',
          textShadowBlur: 5
        }
      }
    }
  });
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
    await ApiClient.saveJob(payload, id || null);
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
    await ApiClient.saveStep(payload, id || null);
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
    await ApiClient.deleteJob(id);
    fetchJobs();
  } catch (err) {
    alert(err.message);
  }
}

async function deleteStep(jobId, stepId) {
  if (!confirm('Are you sure you want to delete this process step?')) return;
  try {
    await ApiClient.deleteStep(stepId);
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

// Calculate and format expiration time remaining
const formatExpirationRemaining = (dateStr) => {
  if (!dateStr) return `<span class="text-muted">-</span>`;
  
  // Calculate difference based on midnight local time of both dates
  const expDate = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  expDate.setHours(0, 0, 0, 0);
  
  const diffTime = expDate - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays < 0) {
    const absDays = Math.abs(diffDays);
    return `<span class="expires-expired">${absDays} ${absDays === 1 ? 'day' : 'days'} ago</span>`;
  } else if (diffDays === 0) {
    return `<span class="expires-today">Today</span>`;
  } else if (diffDays === 1) {
    return `<span class="expires-soon">1 day left</span>`;
  } else if (diffDays <= 5) {
    return `<span class="expires-soon">${diffDays} days left</span>`;
  } else {
    return `<span class="expires-safe">${diffDays} days left</span>`;
  }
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

  // Sort jobs if a sort column is set
  if (currentSortColumn) {
    filteredJobs.sort((a, b) => {
      let valA, valB;
      
      switch (currentSortColumn) {
        case 'position_name':
          valA = a.position_name.toLowerCase();
          valB = b.position_name.toLowerCase();
          break;
        case 'company':
          valA = a.company.toLowerCase();
          valB = b.company.toLowerCase();
          break;
        case 'source':
          valA = (a.source || '').toLowerCase();
          valB = (b.source || '').toLowerCase();
          break;
        case 'status':
          valA = a.status.toLowerCase();
          valB = b.status.toLowerCase();
          break;
        case 'application_date':
          valA = a.application_date || '';
          valB = b.application_date || '';
          break;
        case 'expiration_date':
        case 'expiration_days':
          valA = a.expiration_date || '';
          valB = b.expiration_date || '';
          break;
        case 'feedback':
          valA = (a.feedback || '').toLowerCase();
          valB = (b.feedback || '').toLowerCase();
          break;
        default:
          return 0;
      }
      
      // Pin empty values to the bottom regardless of sort direction
      if (valA === '' && valB !== '') return 1;
      if (valB === '' && valA !== '') return -1;
      
      if (valA < valB) return currentSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return currentSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  if (filteredJobs.length === 0) {
    jobsContainer.innerHTML = `
      <tr>
        <td colspan="9" class="no-data-cell">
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
      <td>${formatExpirationRemaining(job.expiration_date)}</td>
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

// System Guide (Readme) Modal functions
async function openReadmeModal() {
  readmeModal.classList.add('active');
  try {
    readmeContent.innerHTML = `<p style="text-align: center; color: var(--text-secondary); margin: 2rem 0;">Loading system guide...</p>`;
    const readmeText = await ApiClient.getReadme();
    readmeContent.innerHTML = renderMarkdownToHTML(readmeText);
  } catch (err) {
    readmeContent.innerHTML = `<p style="color: var(--accent-red); text-align: center; padding: 2rem 0;">Error loading guide: ${escapeHTML(err.message)}</p>`;
  }
}

function closeReadmeModal() {
  readmeModal.classList.remove('active');
}

// Safe, style-aware markdown parser for premium rendering
function renderMarkdownToHTML(md) {
  if (!md) return '';
  
  // Escaping all HTML content first for safety
  let html = escapeHTML(md);
  
  // Replace code blocks first to protect code characters
  html = html.replace(/```([\s\S]*?)```/g, (match, code) => {
    // Unescape html-escaped characters specifically inside the pre blocks
    const unescapedCode = code
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'");
    return `<pre style="background: rgba(0, 0, 0, 0.3); padding: 1.25rem; border-radius: 10px; border: 1px solid var(--glass-border); overflow-x: auto; font-family: monospace; font-size: 0.85rem; margin: 1rem 0; box-shadow: inset 0 2px 8px rgba(0,0,0,0.5);"><code style="color: var(--accent-cyan);">${escapeHTML(unescapedCode)}</code></pre>`;
  });

  // Convert headers (headings)
  html = html.replace(/^### (.*$)/gim, '<h3 style="font-family: var(--font-title); font-weight: 600; font-size: 1.1rem; color: #fff; margin: 1.5rem 0 0.5rem 0; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.25rem;">$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2 style="font-family: var(--font-title); font-weight: 700; font-size: 1.35rem; color: var(--accent-cyan); margin: 2rem 0 1rem 0; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 0.5rem;">$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1 style="font-family: var(--font-title); font-weight: 800; font-size: 1.65rem; color: #fff; margin: 0 0 1.5rem 0; background: linear-gradient(135deg, var(--accent-purple), var(--accent-cyan)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; border-bottom: 1px solid var(--glass-border); padding-bottom: 0.75rem;">$1</h1>');

  // Convert Bold text (**text**)
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong style="color: #fff; font-weight: 600;">$1</strong>');

  // Convert Inline code (`code`)
  html = html.replace(/`(.*?)`/g, '<code style="background: rgba(255, 255, 255, 0.08); padding: 0.2rem 0.4rem; border-radius: 4px; color: #c084fc; font-family: monospace; font-size: 0.85rem;">$1</code>');

  // Convert Horizontal rules
  html = html.replace(/^---$/gim, '<hr style="border: 0; border-top: 1px solid var(--glass-border); margin: 1.75rem 0;">');

  // Parse lines to handle bullet lists
  let lines = html.split('\n');
  let inList = false;
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].trim();
    if (line.startsWith('- ')) {
      let content = line.substring(2);
      if (!inList) {
        lines[i] = `<ul style="list-style-type: none; padding-left: 0; margin-top: 0.5rem; margin-bottom: 1rem;">\n<li style="position: relative; padding-left: 1.25rem; margin-bottom: 0.5rem; color: var(--text-secondary);"><span style="position: absolute; left: 0; top: 0.5rem; width: 6px; height: 6px; border-radius: 50%; background: var(--accent-cyan);"></span>${content}</li>`;
        inList = true;
      } else {
        lines[i] = `<li style="position: relative; padding-left: 1.25rem; margin-bottom: 0.5rem; color: var(--text-secondary);"><span style="position: absolute; left: 0; top: 0.5rem; width: 6px; height: 6px; border-radius: 50%; background: var(--accent-cyan);"></span>${content}</li>`;
      }
    } else {
      if (inList) {
        lines[i] = '</ul>\n' + lines[i];
        inList = false;
      }
    }
  }
  if (inList) {
    lines.push('</ul>');
  }
  html = lines.join('\n');

  // Parse paragraphs by grouping non-structural double linebreaks
  html = html.split('\n\n').map(p => {
    const trimmed = p.trim();
    if (!trimmed) return '';
    // Skip wrapping block elements in paragraphs
    if (trimmed.startsWith('<h') || trimmed.startsWith('<pre') || trimmed.startsWith('<ul') || trimmed.startsWith('<hr') || trimmed.startsWith('</ul')) {
      return p;
    }
    return `<p style="margin-bottom: 1.25rem; color: var(--text-secondary);">${p}</p>`;
  }).join('\n');

  return html;
}

// Tab Switching Routines
function switchTab(tabId) {
  activeTab = tabId;
  const tabApplications = document.getElementById('tab-applications');
  const tabCompanies = document.getElementById('tab-companies');
  const viewApplications = document.getElementById('applications-tab-view');
  const viewCompanies = document.getElementById('companies-tab-view');
  
  if (tabId === 'applications') {
    tabApplications.classList.add('active');
    tabCompanies.classList.remove('active');
    viewApplications.style.display = 'block';
    viewCompanies.style.display = 'none';
  } else if (tabId === 'companies') {
    tabApplications.classList.remove('active');
    tabCompanies.classList.add('active');
    viewApplications.style.display = 'none';
    viewCompanies.style.display = 'block';
    
    renderCompanies();
  }
}

// Render company/source statistics grid
function renderCompanies() {
  const companiesContainer = document.getElementById('companies-container');
  if (!companiesContainer) return;
  
  companiesContainer.innerHTML = '';

  // Update header text based on grouping type
  const columnTitle = document.getElementById('group-column-title');
  if (columnTitle) {
    columnTitle.textContent = currentGroupBy === 'company' ? 'Company' : 'Source';
  }
  
  // Aggregate jobs based on group-by selection
  const aggregationMap = {};
  jobsState.forEach(job => {
    let originalKey = currentGroupBy === 'company' ? (job.company || 'Unknown') : (job.source || 'Direct / Unknown');
    let canonicalKey = originalKey.trim().toLowerCase();
    
    if (!aggregationMap[canonicalKey]) {
      aggregationMap[canonicalKey] = {
        name: originalKey, // Retain the first encountered case-sensitive name
        total: 0,
        statuses: {
          'Interested': 0,
          'Applied': 0,
          'Interviewing': 0,
          'Offer Received': 0,
          'Rejected': 0,
          'Expired': 0
        }
      };
    }
    aggregationMap[canonicalKey].total++;
    if (aggregationMap[canonicalKey].statuses[job.status] !== undefined) {
      aggregationMap[canonicalKey].statuses[job.status]++;
    }
  });
  
  const aggregationList = Object.values(aggregationMap);
  
  if (aggregationList.length === 0) {
    companiesContainer.innerHTML = `
      <tr>
        <td colspan="4" class="no-data-cell">
          <div class="no-data">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="no-data-icon">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="8" y1="12" x2="16" y2="12"></line>
            </svg>
            <p>No data found to aggregate.</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }
  
  // Sorting aggregationList if a sort column is set
  if (companySortColumn) {
    aggregationList.sort((a, b) => {
      let valA, valB;
      if (companySortColumn === 'company_name') {
        valA = a.name.toLowerCase();
        valB = b.name.toLowerCase();
      } else if (companySortColumn === 'job_count') {
        valA = a.total;
        valB = b.total;
      }
      
      if (valA < valB) return companySortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return companySortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }
  
  aggregationList.forEach(item => {
    const tr = document.createElement('tr');
    
    // Status breakdown badges
    const statusBadges = Object.entries(item.statuses)
      .filter(([status, count]) => count > 0)
      .map(([status, count]) => {
        const statusClass = status.toLowerCase().replace(' ', '');
        return `<span class="badge badge-${statusClass}" style="margin-right: 0.4rem; margin-bottom: 0.2rem;">${count} ${status}</span>`;
      }).join('');
      
    tr.innerHTML = `
      <td style="font-weight: 600; color: #fff;">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <span class="company-dot" style="background: ${currentGroupBy === 'company' ? 'var(--accent-cyan)' : 'var(--accent-purple)'};"></span>
          <span>${escapeHTML(item.name)}</span>
        </div>
      </td>
      <td>
        <span style="font-weight: 700; color: var(--accent-cyan); font-size: 1.1rem;">${item.total}</span>
        <span style="color: var(--text-secondary); font-size: 0.85rem; margin-left: 0.25rem;">${item.total === 1 ? 'position' : 'positions'}</span>
      </td>
      <td>
        <div style="display: flex; flex-wrap: wrap; align-items: center;">
          ${statusBadges || '<span class="text-muted" style="font-size: 0.85rem; font-style: italic;">No active status</span>'}
        </div>
      </td>
      <td class="actions-td">
        <button class="btn btn-secondary btn-view-group-jobs" data-key="${escapeHTML(item.name)}" style="padding: 0.35rem 0.65rem; font-size: 0.75rem;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="icon-inline" style="color: var(--accent-cyan);">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          View Jobs
        </button>
      </td>
    `;
    
    tr.querySelector('.btn-view-group-jobs').addEventListener('click', () => {
      viewJobsForGroup(item.name);
    });
    
    companiesContainer.appendChild(tr);
  });
}

// Drill-down filters by company or source name and switches to applications view
function viewJobsForGroup(keyValue) {
  if (keyValue === 'Direct / Unknown') {
    searchInput.value = '';
    searchQuery = '';
  } else {
    searchInput.value = keyValue;
    searchQuery = keyValue.toLowerCase();
  }
  
  renderJobs();
  switchTab('applications');
}

