const API_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) ||
  'http://localhost:5001';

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
 * @param {string} token
 * @returns {Promise<{ status: string, data: { user: object } }>}
 */
export async function getCurrentUser(token) {
  if (!token) {
    throw new Error('No authentication token provided');
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  return handleResponse(response);
}
