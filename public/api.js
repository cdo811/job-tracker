/**
 * CareerPath Client API Layer
 * 
 * This module encapsulates all AJAX/fetch operations to communicate with the
 * backend REST endpoints, keeping the presentation layer separated from the data fetching layer.
 * 
 * Documentation:
 * - All methods return a Promise.
 * - Errors are thrown for non-2xx HTTP responses and must be handled in the caller.
 */

const ApiClient = {
  /**
   * Fetches all job applications along with their associated interview steps.
   * @async
   * @returns {Promise<Array<Object>>} A promise that resolves to an array of job application objects.
   */
  async getJobs() {
    const res = await fetch('/api/jobs');
    if (!res.ok) throw new Error('Failed to fetch jobs');
    return await res.json();
  },

  /**
   * Saves (creates or updates) a job application on the server.
   * If an ID is provided, it performs a PUT request to update; otherwise, it sends a POST request.
   * @async
   * @param {Object} jobData - The payload containing the job details.
   * @param {string} jobData.position_name - The title of the job position.
   * @param {string} jobData.company - The name of the company.
   * @param {string} [jobData.source] - The job board or referral source.
   * @param {string} jobData.status - The current state of the application.
   * @param {string} [jobData.application_date] - ISO string date of application.
   * @param {string} [jobData.expiration_date] - ISO string date of expiration.
   * @param {string} [jobData.feedback] - Notes or feedback.
   * @param {number|string} [id] - The unique identifier of the job (null for new applications).
   * @returns {Promise<Object>} JSON response containing status and ID/message.
   */
  async saveJob(jobData, id = null) {
    let url = '/api/jobs';
    let method = 'POST';
    if (id) {
      url = `/api/jobs/${id}`;
      method = 'PUT';
    }

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(jobData)
    });
    if (!res.ok) throw new Error('Failed to save job details');
    return await res.json();
  },

  /**
   * Deletes a job application and all its corresponding steps.
   * @async
   * @param {number|string} id - The ID of the job to delete.
   * @returns {Promise<Object>} Confirmation message from the server.
   */
  async deleteJob(id) {
    const res = await fetch(`/api/jobs/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete job application');
    return await res.json();
  },

  /**
   * Saves (creates or updates) a pipeline step associated with a job application.
   * If a step ID is provided, it updates the step; otherwise, it creates a new step.
   * @async
   * @param {Object} stepData - The step details.
   * @param {number|string} stepData.job_id - The ID of the job this step belongs to.
   * @param {string} stepData.step_name - The name/title of the step.
   * @param {string} stepData.status - Status of the step (Pending, Passed, Failed, Completed).
   * @param {string} [stepData.step_date] - Date of the step.
   * @param {string} [stepData.feedback] - Feedback notes.
   * @param {number|string} [stepId] - The unique ID of the step (null if creating).
   * @returns {Promise<Object>} Server response.
   */
  async saveStep(stepData, stepId = null) {
    let url = '/api/steps';
    let method = 'POST';
    if (stepId) {
      url = `/api/steps/${stepId}`;
      method = 'PUT';
    }

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(stepData)
    });
    if (!res.ok) throw new Error('Failed to save pipeline step');
    return await res.json();
  },

  /**
   * Deletes a pipeline step.
   * @async
   * @param {number|string} stepId - The ID of the pipeline step to delete.
   * @returns {Promise<Object>} Server response.
   */
  async deleteStep(stepId) {
    const res = await fetch(`/api/steps/${stepId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete pipeline step');
    return await res.json();
  },

  /**
   * Fetches the server README.md file content.
   * @async
   * @returns {Promise<string>} The text content of the README.md file.
   */
  async getReadme() {
    const res = await fetch('/api/readme');
    if (!res.ok) throw new Error('Failed to load README.md');
    const data = await res.json();
    return data.content;
  }
};
