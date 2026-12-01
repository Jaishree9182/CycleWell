const API_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) ||
  'http://localhost:5001';

export const TOKEN_KEY = 'cyclewell_auth_token';

/**
 * Get stored JWT auth token from localStorage
 * @returns {string|null}
 */
export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || null;
}

/**
 * Check backend health status
 * @returns {Promise<{ status: string, service?: string, timestamp?: string }>}
 */
export async function getHealthStatus() {
  const response = await fetch(`${API_BASE_URL}/api/health`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
}

/**
 * Helper to handle HTTP response and extract JSON or error message
 * @param {Response} response
 * @returns {Promise<any>}
 */
async function handleResponse(response) {
  let data;
  try {
    data = await response.json();
  } catch (err) {
    data = null;
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || (data?.errors && data.errors.join(', ')) || `Request failed with status ${response.status}`;
    throw new Error(errorMessage);
  }

  return data;
}

/**
 * Helper to build auth headers
 * @param {string} [token]
 * @returns {HeadersInit}
 */
function getAuthHeaders(token) {
  const authToken = token || getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  return headers;
}

/* ==========================================================================
   AUTHENTICATION API METHODS
   ========================================================================== */

/**
 * Register a new user
 * Maps fullName -> name
 * @param {{ fullName: string, email: string, password: string, cycleSettings?: object }} userData
 * @returns {Promise<{ status: string, data: { user: object, token: string } }>}
 */
export async function registerUser({ fullName, email, password, cycleSettings }) {
  const payload = {
    name: fullName ? fullName.trim() : '',
    email: email ? email.trim() : '',
    password,
  };

  if (cycleSettings) {
    payload.cycleSettings = cycleSettings;
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  return handleResponse(response);
}

/**
 * Login an existing user
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<{ status: string, data: { user: object, token: string } }>}
 */
export async function loginUser({ email, password }) {
  const payload = {
    email: email ? email.trim() : '',
    password,
  };

  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  return handleResponse(response);
}

/**
 * Get current user profile using JWT token
 * @param {string} [token]
 * @returns {Promise<{ status: string, data: { user: object } }>}
 */
export async function getCurrentUser(token) {
  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  return handleResponse(response);
}

/* ==========================================================================
   CYCLE API METHODS (/api/cycles)
   ========================================================================== */

/**
 * Create a new menstrual cycle
 * @param {{ startDate: string|Date, periodEndDate?: string|Date, isOngoing?: boolean, notes?: string }} cycleData
 * @param {string} [token]
 * @returns {Promise<{ status: string, data: { cycle: object } }>}
 */
export async function createCycle(cycleData, token) {
  const response = await fetch(`${API_BASE_URL}/api/cycles`, {
    method: 'POST',
    headers: getAuthHeaders(token),
    body: JSON.stringify(cycleData),
  });

  return handleResponse(response);
}

/**
 * Retrieve cycles with optional pagination
 * @param {{ page?: number, limit?: number }} [params]
 * @param {string} [token]
 * @returns {Promise<{ status: string, results: number, pagination: object, data: { cycles: Array } }>}
 */
export async function getCycles(params = {}, token) {
  const query = new URLSearchParams();
  if (params.page !== undefined) query.set('page', params.page);
  if (params.limit !== undefined) query.set('limit', params.limit);

  const queryString = query.toString();
  const url = `${API_BASE_URL}/api/cycles${queryString ? `?${queryString}` : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  return handleResponse(response);
}

/**
 * Update an existing cycle by ID
 * @param {string} id
 * @param {{ startDate?: string|Date, periodEndDate?: string|Date, endDate?: string|Date, isOngoing?: boolean, notes?: string }} updates
 * @param {string} [token]
 * @returns {Promise<{ status: string, data: { cycle: object } }>}
 */
export async function updateCycle(id, updates, token) {
  if (!id) {
    throw new Error('Cycle ID is required for update');
  }

  const response = await fetch(`${API_BASE_URL}/api/cycles/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(token),
    body: JSON.stringify(updates),
  });

  return handleResponse(response);
}

/**
 * Delete a cycle by ID
 * @param {string} id
 * @param {string} [token]
 * @returns {Promise<{ status: string, message: string }>}
 */
export async function deleteCycle(id, token) {
  if (!id) {
    throw new Error('Cycle ID is required for deletion');
  }

  const response = await fetch(`${API_BASE_URL}/api/cycles/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(token),
  });

  return handleResponse(response);
}

/**
 * Retrieve cycle predictions, pattern stats, and non-diagnostic anomaly alerts
 * @param {string} [token]
 * @returns {Promise<{ success: boolean, prediction: object, anomalies: Array, summaryStats: object, disclaimer: string }>}
 */
export async function getCycleInsights(token) {
  const response = await fetch(`${API_BASE_URL}/api/cycles/insights`, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  return handleResponse(response);
}

/* ==========================================================================
   DAILY LOG API METHODS (/api/logs)
   ========================================================================== */

/**
 * Create or upsert a daily log
 * @param {{ date: string|Date, flow?: string, symptoms?: string[], mood?: string, notes?: string, cycleId?: string }} logData
 * @param {string} [token]
 * @returns {Promise<{ status: string, data: { dailyLog: object } }>}
 */
export async function upsertDailyLog(logData, token) {
  const response = await fetch(`${API_BASE_URL}/api/logs`, {
    method: 'POST',
    headers: getAuthHeaders(token),
    body: JSON.stringify(logData),
  });

  return handleResponse(response);
}

/**
 * Retrieve daily logs within a specified date range
 * @param {{ startDate: string, endDate: string }} range
 * @param {string} [token]
 * @returns {Promise<{ status: string, results: number, data: { dailyLogs: Array } }>}
 */
export async function getDailyLogs({ startDate, endDate }, token) {
  if (!startDate || !endDate) {
    throw new Error('startDate and endDate are required to fetch daily logs');
  }

  const query = new URLSearchParams({ startDate, endDate });
  const url = `${API_BASE_URL}/api/logs?${query.toString()}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  return handleResponse(response);
}

/**
 * Update a daily log by ID
 * @param {string} id
 * @param {{ flow?: string, symptoms?: string[], mood?: string, notes?: string }} updates
 * @param {string} [token]
 * @returns {Promise<{ status: string, data: { dailyLog: object } }>}
 */
export async function updateDailyLog(id, updates, token) {
  if (!id) {
    throw new Error('Daily log ID is required for update');
  }

  const response = await fetch(`${API_BASE_URL}/api/logs/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(token),
    body: JSON.stringify(updates),
  });

  return handleResponse(response);
}

/**
 * Delete a daily log by ID
 * @param {string} id
 * @param {string} [token]
 * @returns {Promise<{ status: string, message: string }>}
 */
export async function deleteDailyLog(id, token) {
  if (!id) {
    throw new Error('Daily log ID is required for deletion');
  }

  const response = await fetch(`${API_BASE_URL}/api/logs/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(token),
  });

  return handleResponse(response);
}

/* ==========================================================================
   BODY LITERACY SCORE API METHODS
   ========================================================================== */

/**
 * Fetch Body Literacy Score for authenticated user
 * @param {string} [token]
 * @returns {Promise<{
 *   status: string,
 *   data: {
 *     score: number,
 *     status: string,
 *     tier: string,
 *     evaluatedDays: number,
 *     breakdown: {
 *       consistency: { score: number, max: number, daysLogged: number, daysExpected: number, ratio: number },
 *       cycleAwareness: { score: number, max: number, hasCycle: boolean, periodCompletenessScore: number, notesScore: number },
 *       symptomAwareness: { score: number, max: number, observedRatio: number, targetRatio: number },
 *       emotionalAwareness: { score: number, max: number, moodRatio: number, targetRatio: number }
 *     },
 *     recommendation: { key: string, text: string }
 *   }
 * }>}
 */
export async function getBodyLiteracyScore(token) {
  const response = await fetch(`${API_BASE_URL}/api/score`, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  return handleResponse(response);
}

/* ==========================================================================
   HORMONE CONDITION PREFERENCES API METHODS (/api/conditions)
   ========================================================================== */

/**
 * Fetch condition / health preferences for authenticated user
 * @param {string} [token]
 * @returns {Promise<{
 *   status: string,
 *   data: {
 *     healthPreferences: {
 *       conditions: string[],
 *       preferenceStatus: 'NOT_SET' | 'SELECTED' | 'NONE' | 'PREFER_NOT_TO_SAY',
 *       updatedAt: string
 *     }
 *   }
 * }>}
 */
export async function getConditionPreferences(token) {
  const response = await fetch(`${API_BASE_URL}/api/conditions`, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  return handleResponse(response);
}

/**
 * Update condition / health preferences for authenticated user
 * @param {{ conditions: string[], preferenceStatus: string }} preferences
 * @param {string} [token]
 * @returns {Promise<{
 *   status: string,
 *   data: {
 *     healthPreferences: {
 *       conditions: string[],
 *       preferenceStatus: 'NOT_SET' | 'SELECTED' | 'NONE' | 'PREFER_NOT_TO_SAY',
 *       updatedAt: string
 *     }
 *   }
 * }>}
 */
export async function updateConditionPreferences(preferences, token) {
  const response = await fetch(`${API_BASE_URL}/api/conditions`, {
    method: 'PUT',
    headers: getAuthHeaders(token),
    body: JSON.stringify(preferences),
  });

  return handleResponse(response);
}

/* ==========================================================================
   LIFESTYLE GUIDANCE API METHODS (/api/guidance)
   ========================================================================== */

/**
 * Fetch personalized lifestyle guidance for authenticated user
 * @param {string} [token]
 * @returns {Promise<{ status: string, data: object }>}
 */
export async function getLifestyleGuidance(token) {
  const response = await fetch(`${API_BASE_URL}/api/guidance`, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  return handleResponse(response);
}


/* ==========================================================================
   SMART REMINDERS API METHODS (/api/reminders)
   ========================================================================== */

export async function getReminders(token) {
  const response = await fetch(`${API_BASE_URL}/api/reminders`, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  return handleResponse(response);
}

export async function updateReminderPreferences(preferences, token) {
  const response = await fetch(`${API_BASE_URL}/api/reminders/preferences`, {
    method: 'PUT',
    headers: getAuthHeaders(token),
    body: JSON.stringify(preferences),
  });

  return handleResponse(response);
}

export async function dismissReminder(reminderId, token) {
  const response = await fetch(`${API_BASE_URL}/api/reminders/${reminderId}/dismiss`, {
    method: 'PATCH',
    headers: getAuthHeaders(token),
  });

  return handleResponse(response);
}

/* ==========================================================================
   DOCTOR REPORTS API METHODS (/api/reports)
   ========================================================================== */

export async function getDoctorReport({ startDate, endDate }, token) {
  const params = new URLSearchParams({ startDate, endDate });
  const response = await fetch(`${API_BASE_URL}/api/reports?${params.toString()}`, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  return handleResponse(response);
}
