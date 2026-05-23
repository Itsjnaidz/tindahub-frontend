/* ============================================================
   TINDAHUB FRONTEND - AUTHENTICATION API MODULE
   OTP generation, verification, logout operations
   ============================================================ */

const authAPI = {
  /**
   * Generate OTP for phone number
   * @param {string} phone - Phone number in format 09XXXXXXXXX
   * @returns {Promise<object>} - Response with OTP generation status
   */
  async generateOTP(phone) {
    try {
      Logger.debug('Generating OTP for phone', { phone });

      if (!phone || !CONFIG.REGEX.PHONE.test(phone)) {
        throw new Error('Invalid phone number format');
      }

      const response = await apiClient.post(
        CONFIG.ENDPOINTS.AUTH_GENERATE_OTP,
        { phone }
      );

      Logger.info(CONFIG.SUCCESS.LOGIN, { phone });
      return response;
    } catch (error) {
      Logger.error('Failed to generate OTP', { error: error.message });
      throw error;
    }
  },

  /**
   * Verify OTP and authenticate user
   * @param {string} phone - Phone number
   * @param {string} otp - 6-digit OTP code
   * @returns {Promise<object>} - Response with JWT token and user data
   */
  async verifyOTP(phone, otp) {
    try {
      Logger.debug('Verifying OTP', { phone });

      if (!phone || !CONFIG.REGEX.PHONE.test(phone)) {
        throw new Error('Invalid phone number format');
      }

      if (!otp || !CONFIG.REGEX.OTP.test(otp)) {
        throw new Error('Invalid OTP format (must be 6 digits)');
      }

      const response = await apiClient.post(
        CONFIG.ENDPOINTS.AUTH_VERIFY_OTP,
        { phone, otp }
      );

      // Store token and user data
      if (response.token) {
        apiClient.setToken(response.token);
      }

      if (response.user) {
        apiClient.setUser(response.user);
      }

      Logger.info('OTP verified successfully', { phone });
      return response;
    } catch (error) {
      Logger.error('Failed to verify OTP', { error: error.message });
      throw error;
    }
  },

  /**
   * Logout user and clear authentication
   * @returns {Promise<object>} - Logout response
   */
  async logout() {
    try {
      Logger.debug('Logging out user');

      // Call logout endpoint
      const response = await apiClient.post(CONFIG.ENDPOINTS.AUTH_LOGOUT, {});

      // Clear authentication data
      apiClient.clearAuth();

      // Clear cart
      try {
        localStorage.removeItem(CONFIG.STORAGE.CART);
      } catch (e) {
        Logger.warn('Failed to clear cart from storage');
      }

      Logger.info(CONFIG.SUCCESS.LOGOUT);
      return response;
    } catch (error) {
      // Clear auth data even if logout endpoint fails
      apiClient.clearAuth();
      Logger.warn('Logout endpoint failed, but auth data cleared', { error: error.message });
      return { message: 'Logged out successfully' };
    }
  },

  /**
   * Check if user is currently authenticated
   * @returns {boolean}
   */
  isAuthenticated() {
    return apiClient.isAuthenticated();
  },

  /**
   * Get current user data
   * @returns {object|null}
   */
  getCurrentUser() {
    return apiClient.getUser();
  },

  /**
   * Get current JWT token
   * @returns {string|null}
   */
  getToken() {
    return apiClient.getToken();
  },

  /**
   * Validate phone number format
   * @param {string} phone
   * @returns {boolean}
   */
  validatePhone(phone) {
    return CONFIG.REGEX.PHONE.test(phone);
  },

  /**
   * Validate OTP format
   * @param {string} otp
   * @returns {boolean}
   */
  validateOTP(otp) {
    return CONFIG.REGEX.OTP.test(otp);
  },
};

// Export authentication API module
if (typeof module !== 'undefined' && module.exports) {
  module.exports = authAPI;
}
