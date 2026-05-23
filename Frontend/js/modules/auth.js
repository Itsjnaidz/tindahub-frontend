/* ============================================================
   TINDAHUB FRONTEND - AUTHENTICATION MODULE
   Event handling, login/logout flow, token management
   ============================================================ */

const authModule = {
  /**
   * Initialize authentication module
   */
  init() {
    Logger.debug('Initializing authentication module');

    // Check if user is already logged in
    const user = apiClient.getUser();
    if (user) {
      Logger.info('User already authenticated', { phone: user.phone });
      this.updateUIForLoggedInUser(user);
    }

    // Setup event listeners
    this.setupEventListeners();
  },

  /**
   * Setup form event listeners
   */
  setupEventListeners() {
    // OTP generation form
    const generateOTPForm = document.getElementById('generate-otp-form');
    if (generateOTPForm) {
      generateOTPForm.addEventListener('submit', (e) => this.handleGenerateOTP(e));
    }

    // OTP verification form
    const verifyOTPForm = document.getElementById('verify-otp-form');
    if (verifyOTPForm) {
      verifyOTPForm.addEventListener('submit', (e) => this.handleVerifyOTP(e));
    }

    // Logout buttons
    const logoutButtons = document.querySelectorAll('[data-action="logout"]');
    logoutButtons.forEach(btn => {
      btn.addEventListener('click', (e) => this.handleLogout(e));
    });

    // Phone input validation
    const phoneInputs = document.querySelectorAll('input[type="tel"], input[name="phone"]');
    phoneInputs.forEach(input => {
      input.addEventListener('input', (e) => this.validatePhoneInput(e));
      input.addEventListener('blur', (e) => this.formatPhoneInput(e));
    });

    // OTP input validation
    const otpInputs = document.querySelectorAll('input[data-type="otp"]');
    otpInputs.forEach(input => {
      input.addEventListener('input', (e) => this.handleOTPInput(e));
    });
  },

  /**
   * Handle OTP generation
   * @param {Event} event
   */
  async handleGenerateOTP(event) {
    event.preventDefault();
    Logger.debug('Generating OTP');

    const formData = new FormData(event.target);
    const phone = formData.get('phone');

    // Validate phone
    if (!authAPI.validatePhone(phone)) {
      notificationComponent.error('Please enter a valid Philippine phone number (e.g., 09171234567)');
      return;
    }

    try {
      // Disable form
      const submitBtn = event.target.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner sm"></span> Sending...';

      // Call API
      await authAPI.generateOTP(phone);

      notificationComponent.success(
        'OTP sent to your phone number',
        'Code sent successfully'
      );

      // Show OTP verification section
      const verifySection = document.getElementById('verify-otp-section');
      if (verifySection) {
        verifySection.style.display = 'block';
        verifySection.scrollIntoView({ behavior: 'smooth' });
      }

      // Store phone for verification
      sessionStorage.setItem('pending_phone', phone);

      // Enable resend timer
      this.startResendTimer(submitBtn, originalText);
    } catch (error) {
      Logger.error('Failed to generate OTP', error);
      notificationComponent.error(error.message || 'Failed to send OTP. Please try again.');
    } finally {
      const submitBtn = event.target.querySelector('button[type="submit"]');
      if (!submitBtn.disabled) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    }
  },

  /**
   * Handle OTP verification
   * @param {Event} event
   */
  async handleVerifyOTP(event) {
    event.preventDefault();
    Logger.debug('Verifying OTP');

    const formData = new FormData(event.target);
    const phone = formData.get('phone') || sessionStorage.getItem('pending_phone');
    const otp = formData.get('otp');

    // Validate
    if (!authAPI.validatePhone(phone)) {
      notificationComponent.error('Invalid phone number');
      return;
    }

    if (!authAPI.validateOTP(otp)) {
      notificationComponent.error('OTP must be 6 digits');
      return;
    }

    try {
      const submitBtn = event.target.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner sm"></span> Verifying...';

      // Call API
      const response = await authAPI.verifyOTP(phone, otp);

      notificationComponent.success('Login successful!', 'Welcome');

      // Update UI
      this.updateUIForLoggedInUser(response.user);

      // Clear session storage
      sessionStorage.removeItem('pending_phone');

      // Redirect after short delay
      setTimeout(() => {
        window.location.href = '/index.html';
      }, 1500);
    } catch (error) {
      Logger.error('Failed to verify OTP', error);
      notificationComponent.error(error.message || 'Invalid OTP. Please try again.');
      
      const submitBtn = event.target.querySelector('button[type="submit"]');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Verify OTP';
    }
  },

  /**
   * Handle logout
   * @param {Event} event
   */
  async handleLogout(event) {
    event.preventDefault();

    const confirmed = await notificationComponent.confirm({
      title: 'Logout',
      message: 'Are you sure you want to logout?',
      confirmText: 'Logout',
      cancelText: 'Cancel',
      type: 'warning',
    });

    if (!confirmed) return;

    try {
      Logger.debug('Logging out');

      // Call logout API
      await authAPI.logout();

      notificationComponent.success('Logged out successfully');

      // Redirect to login
      setTimeout(() => {
        window.location.href = '/login.html';
      }, 1000);
    } catch (error) {
      Logger.error('Logout error', error);
      // Still redirect even if API call fails
      window.location.href = '/login.html';
    }
  },

  /**
   * Start resend OTP timer
   * @param {HTMLElement} btn - Button element
   * @param {string} originalText - Original button text
   */
  startResendTimer(btn, originalText) {
    const duration = 60; // 60 seconds
    let remaining = duration;

    btn.disabled = true;

    const interval = setInterval(() => {
      btn.textContent = `Resend in ${remaining}s`;
      remaining--;

      if (remaining < 0) {
        clearInterval(interval);
        btn.disabled = false;
        btn.textContent = originalText;
      }
    }, 1000);
  },

  /**
   * Validate phone input
   * @param {Event} event
   */
  validatePhoneInput(event) {
    const input = event.target;
    // Only allow digits
    input.value = input.value.replace(/\D/g, '');
    // Limit to 11 digits
    if (input.value.length > 11) {
      input.value = input.value.slice(0, 11);
    }
  },

  /**
   * Format phone input
   * @param {Event} event
   */
  formatPhoneInput(event) {
    const input = event.target;
    let phone = input.value.replace(/\D/g, '');

    if (phone.length > 0) {
      if (!phone.startsWith('0') && !phone.startsWith('63')) {
        phone = '0' + phone;
      }
      input.value = phone;
    }
  },

  /**
   * Handle OTP input with auto-focus
   * @param {Event} event
   */
  handleOTPInput(event) {
    const input = event.target;
    // Only allow digits
    input.value = input.value.replace(/\D/g, '');
    // Limit to 6 digits
    if (input.value.length > 6) {
      input.value = input.value.slice(0, 6);
    }

    // Auto-focus to next field if this is a multi-field OTP input
    if (input.value.length === 1 && input.nextElementSibling) {
      input.nextElementSibling.focus();
    }
  },

  /**
   * Update UI after login
   * @param {object} user - User data
   */
  updateUIForLoggedInUser(user) {
    Logger.debug('Updating UI for logged-in user', { phone: user.phone });

    // Update navbar if it exists
    const navbar = document.querySelector('nav');
    if (navbar && navbarComponent && navbarComponent.updateUser) {
      navbarComponent.updateUser(navbar, user);
    }

    // Show user-only elements
    const userOnlyElements = document.querySelectorAll('[data-auth="required"]');
    userOnlyElements.forEach(el => {
      el.style.display = 'block';
    });

    // Hide login-only elements
    const loginOnlyElements = document.querySelectorAll('[data-auth="login-only"]');
    loginOnlyElements.forEach(el => {
      el.style.display = 'none';
    });

    // Update user profile displays
    const userPhoneElements = document.querySelectorAll('[data-user-phone]');
    userPhoneElements.forEach(el => {
      el.textContent = user.phone;
    });
  },

  /**
   * Update UI for logged out user
   */
  updateUIForLoggedOutUser() {
    Logger.debug('Updating UI for logged-out user');

    // Hide user-only elements
    const userOnlyElements = document.querySelectorAll('[data-auth="required"]');
    userOnlyElements.forEach(el => {
      el.style.display = 'none';
    });

    // Show login-only elements
    const loginOnlyElements = document.querySelectorAll('[data-auth="login-only"]');
    loginOnlyElements.forEach(el => {
      el.style.display = 'block';
    });

    // Update navbar
    const navbar = document.querySelector('nav');
    if (navbar && navbarComponent && navbarComponent.updateUser) {
      navbarComponent.updateUser(navbar, null);
    }
  },

  /**
   * Require authentication
   * @returns {boolean}
   */
  requireAuth() {
    if (!authAPI.isAuthenticated()) {
      window.location.href = '/login.html';
      return false;
    }
    return true;
  },

  /**
   * Require guest (not logged in)
   * @returns {boolean}
   */
  requireGuest() {
    if (authAPI.isAuthenticated()) {
      window.location.href = '/index.html';
      return false;
    }
    return true;
  },
};

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => authModule.init());
} else {
  authModule.init();
}

// Export authentication module
if (typeof module !== 'undefined' && module.exports) {
  module.exports = authModule;
}
