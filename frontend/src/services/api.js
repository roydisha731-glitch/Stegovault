/**
 * StegoVault API Service Client
 * Handles communication with the FastAPI backend with HttpOnly credentials support.
 */

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

/**
 * Helper to parse backend error responses safely without leaking raw stack traces.
 */
async function handleResponseError(response) {
  let errorMessage = `Request failed with status ${response.status}`;

  // Read response body once to avoid double-consumption stream errors
  const rawText = await response.text().catch(() => '');
  let parsedDetail = null;
  if (rawText) {
    try {
      const errorData = JSON.parse(rawText);
      if (errorData && errorData.detail) {
        parsedDetail = typeof errorData.detail === 'string'
          ? errorData.detail
          : JSON.stringify(errorData.detail);
      }
    } catch {
      // Non-JSON response body (e.g. reverse proxy HTML/plain text)
    }
  }

  if (response.status === 429) {
    const error = new Error(parsedDetail || 'Too many requests. Please wait a moment and try again.');
    error.status = 429;
    throw error;
  }

  if (response.status === 503) {
    const error = new Error(
      parsedDetail || 'StegoVault service is temporarily busy or unavailable (503). Please retry shortly.'
    );
    error.status = 503;
    throw error;
  }

  if (response.status === 502 || response.status === 504) {
    const error = new Error(
      `Unable to reach the StegoVault backend API (${response.status}). Please verify the backend service is running and try again.`
    );
    error.status = response.status;
    throw error;
  }

  if (parsedDetail) {
    errorMessage = parsedDetail;
  } else if (rawText && rawText.length < 300) {
    errorMessage = rawText;
  }

  const error = new Error(errorMessage);
  error.status = response.status;
  throw error;
}

export const apiService = {
  /**
   * Health Check
   * GET /api/health
   */
  async checkHealth() {
    const startTime = performance.now();
    const response = await fetch(`${API_BASE_URL}/health`, {
      credentials: 'include',
    });
    const latency = Math.round(performance.now() - startTime);

    if (!response.ok) {
      await handleResponseError(response);
    }
    const data = await response.json();
    return { data, latency };
  },

  /**
   * Register User Account
   * POST /api/auth/register
   */
  async register(email, password) {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      await handleResponseError(response);
    }
    return await response.json();
  },

  /**
   * Authenticate User Login
   * POST /api/auth/login
   */
  async login(email, password) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      await handleResponseError(response);
    }
    return await response.json();
  },

  /**
   * User Session Logout
   * POST /api/auth/logout
   */
  async logout() {
    const response = await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });

    if (!response.ok) {
      await handleResponseError(response);
    }
    return await response.json();
  },

  /**
   * Get Current Authenticated User Profile
   * GET /api/auth/me
   */
  async getCurrentUser() {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      await handleResponseError(response);
    }
    return await response.json();
  },

  /**
   * Analyze Image (with optional original cover image for MSE/PSNR comparison)
   * POST /api/stego/analyze
   */
  async analyzeImage(imageFile, originalFile = null) {
    const formData = new FormData();
    formData.append('image', imageFile);
    if (originalFile) {
      formData.append('original_image', originalFile);
    }

    const response = await fetch(`${API_BASE_URL}/stego/analyze`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });

    if (!response.ok) {
      await handleResponseError(response);
    }
    return await response.json();
  },

  /**
   * Encrypt & Hide Message (Encode)
   * POST /api/stego/encode
   * Returns a PNG Blob for download & display.
   */
  async encodeMessage(imageFile, message, password) {
    const formData = new FormData();
    formData.append('image', imageFile);
    formData.append('message', message);
    formData.append('password', password);

    const response = await fetch(`${API_BASE_URL}/stego/encode`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });

    if (!response.ok) {
      await handleResponseError(response);
    }
    return await response.blob();
  },

  /**
   * Extract & Decrypt Message (Decode)
   * POST /api/stego/decode
   * Returns JSON { success: true, message: string }
   */
  async decodeMessage(imageFile, password) {
    const formData = new FormData();
    formData.append('image', imageFile);
    formData.append('password', password);

    const response = await fetch(`${API_BASE_URL}/stego/decode`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });

    if (!response.ok) {
      await handleResponseError(response);
    }
    return await response.json();
  },

  /**
   * Get Audit Summary
   * GET /api/audit/summary
   */
  async getAuditSummary() {
    const response = await fetch(`${API_BASE_URL}/audit/summary`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      await handleResponseError(response);
    }
    return await response.json();
  },

  /**
   * Get Audit Logs
   * GET /api/audit/?skip=0&limit=20
   */
  async getAuditLogs(skip = 0, limit = 20) {
    const response = await fetch(`${API_BASE_URL}/audit/?skip=${skip}&limit=${limit}`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      await handleResponseError(response);
    }
    return await response.json();
  },
};
