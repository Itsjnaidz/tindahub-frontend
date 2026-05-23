/* ============================================================
   TINDAHUB FRONTEND - API CLIENT LAYER
   Shared fetch handler, JWT management, error handling
   ============================================================ */

class APIClient {
  constructor(config) {
    this.baseURL = config.API.BASE_URL;
    this.timeout = config.API.TIMEOUT;
    this.retryAttempts = config.API.RETRY_ATTEMPTS;
    this.retryDelay = config.API.RETRY_DELAY;
    this.config = config;
  }

  /**
   * Get JWT token from local storage
   */
  getToken() {
    try {
      const token = localStorage.getItem(this.config.STORAGE.TOKEN);
      return token;
    } catch (error) {
      Logger.error('Failed to retrieve token from storage', error);
      return null;
    }
  }

  /**
   * Set JWT token in local storage
   */
  setToken(token) {
    try {
      if (token) {
        localStorage.setItem(this.config.STORAGE.TOKEN, token);
        Logger.debug('Token stored successfully');
      } else {
        localStorage.removeItem(this.config.STORAGE.TOKEN);
        Logger.debug('Token removed from storage');
      }
    } catch (error) {
      Logger.error('Failed to store token', error);
    }
  }

  /**
   * Get stored user data
   */
  getUser() {
    try {
      const userString = localStorage.getItem(this.config.STORAGE.USER);
      return userString ? JSON.parse(userString) : null;
    } catch (error) {
      Logger.error('Failed to retrieve user data', error);
      return null;
    }
  }

  /**
   * Set user data in local storage
   */
  setUser(user) {
    try {
      if (user) {
        localStorage.setItem(this.config.STORAGE.USER, JSON.stringify(user));
        Logger.debug('User data stored successfully');
      } else {
        localStorage.removeItem(this.config.STORAGE.USER);
        Logger.debug('User data removed from storage');
      }
    } catch (error) {
      Logger.error('Failed to store user data', error);
    }
  }

  /**
   * Clear all authentication data
   */
  clearAuth() {
    this.setToken(null);
    this.setUser(null);
    Logger.debug('Authentication data cleared');
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated() {
    return !!this.getToken();
  }

  /**
   * Build headers with authorization
   */
  buildHeaders(options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  }

  /**
   * Build full URL with query parameters
   */
  buildURL(endpoint, params = null) {
    let url = `${this.baseURL}${endpoint}`;

    if (params && typeof params === 'object') {
      const queryString = Object.entries(params)
        .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
        .join('&');

      if (queryString) {
        url += `?${queryString}`;
      }
    }

    return url;
  }

  /**
   * Fetch with timeout wrapper
   */
  async fetchWithTimeout(url, options = {}) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new Error(this.config.ERRORS.TIMEOUT_ERROR);
      }
      throw error;
    }
  }

  /**
   * Handle API response
   */
  async handleResponse(response) {
    const contentType = response.headers.get('content-type');
    let data;

    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      // Handle specific HTTP errors
      if (response.status === 401) {
        // Unauthorized - clear auth and redirect to login
        this.clearAuth();
        window.location.href = this.config.ROUTES.LOGIN;
        throw new Error(this.config.ERRORS.UNAUTHORIZED);
      }

      if (response.status === 403) {
        throw new Error(this.config.ERRORS.FORBIDDEN);
      }

      if (response.status === 404) {
        throw new Error(this.config.ERRORS.NOT_FOUND);
      }

      if (response.status >= 500) {
        throw new Error(this.config.ERRORS.SERVER_ERROR);
      }

      throw new Error(data.error || data.message || this.config.ERRORS.UNKNOWN_ERROR);
    }

    return data;
  }

  /**
   * Perform HTTP request with retry logic
   */
  async request(endpoint, options = {}) {
    const url = this.buildURL(endpoint, options.params);
    const requestOptions = {
      method: options.method || 'GET',
      headers: this.buildHeaders(options),
    };

    // Add body if provided
    if (options.body) {
      if (typeof options.body === 'string') {
        requestOptions.body = options.body;
      } else {
        requestOptions.body = JSON.stringify(options.body);
      }
    }

    // Retry logic
    let lastError;
    for (let attempt = 0; attempt < this.retryAttempts; attempt++) {
      try {
        Logger.debug(`API Request: ${requestOptions.method} ${endpoint}`, {
          attempt: attempt + 1,
          url,
        });

        const response = await this.fetchWithTimeout(url, requestOptions);
        const data = await this.handleResponse(response);

        Logger.debug(`API Response: ${requestOptions.method} ${endpoint}`, {
          status: response.status,
          data,
        });

        return data;
      } catch (error) {
        lastError = error;
        Logger.warn(`API Request failed (attempt ${attempt + 1}/${this.retryAttempts})`, {
          endpoint,
          error: error.message,
        });

        // Don't retry on 4xx errors (except 408, 429)
        if (error.message.includes('Unauthorized') || error.message.includes('Forbidden') || error.message.includes('not found')) {
          throw error;
        }

        // Wait before retry (exponential backoff)
        if (attempt < this.retryAttempts - 1) {
          await new Promise(resolve => setTimeout(resolve, this.retryDelay * (attempt + 1)));
        }
      }
    }

    Logger.error(`API Request failed after ${this.retryAttempts} attempts`, {
      endpoint,
      error: lastError.message,
    });

    throw lastError;
  }

  /**
   * GET request
   */
  get(endpoint, options = {}) {
    return this.request(endpoint, {
      ...options,
      method: 'GET',
    });
  }

  /**
   * POST request
   */
  post(endpoint, body, options = {}) {
    return this.request(endpoint, {
      ...options,
      method: 'POST',
      body,
    });
  }

  /**
   * PUT request
   */
  put(endpoint, body, options = {}) {
    return this.request(endpoint, {
      ...options,
      method: 'PUT',
      body,
    });
  }

  /**
   * DELETE request
   */
  delete(endpoint, options = {}) {
    return this.request(endpoint, {
      ...options,
      method: 'DELETE',
    });
  }

  /**
   * PATCH request
   */
  patch(endpoint, body, options = {}) {
    return this.request(endpoint, {
      ...options,
      method: 'PATCH',
      body,
    });
  }

  /**
   * Interpolate URL parameters
   * Example: '/product/:productId' -> '/product/123'
   */
  interpolateURL(endpoint, params) {
    let url = endpoint;
    if (params && typeof params === 'object') {
      Object.entries(params).forEach(([key, value]) => {
        url = url.replace(`:${key}`, encodeURIComponent(value));
      });
    }
    return url;
  }
}

/**
 * Create and initialize API client
 */
function createAPIClient(config) {
  return new APIClient(config);
}

// Initialize global API client
const apiClient = createAPIClient(CONFIG);

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { APIClient, createAPIClient, apiClient };
}
