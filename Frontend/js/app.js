/* ============================================================
   TINDAHUB FRONTEND - APPLICATION ORCHESTRATOR
   Entry point for global UI initialization and routing
   ============================================================ */

const TindaHubApp = {
  /**
   * Initialize the entire application
   */
  init() {
    Logger.info('Initializing TindaHub Application');

    // Load required CSS
    this.loadStylesheets();

    // Setup device frame toggle
    this.setupDeviceToggle();

    // Setup navbar
    this.setupNavbar();

    // Initialize modules based on current page
    this.initializePageModules();

    // Check authentication status
    this.checkAuthStatus();

    Logger.info('TindaHub Application initialized successfully');
  },

  /**
   * Load external stylesheets
   */
  loadStylesheets() {
    const stylesheets = [
      '/css/styles.css',
      '/css/components.css',
      '/css/responsive.css',
    ];

    stylesheets.forEach(href => {
      if (!document.querySelector(`link[href="${href}"]`)) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        document.head.appendChild(link);
      }
    });
  },

  /**
   * Setup device frame toggle functionality
   */
  setupDeviceToggle() {
    const toggleBtns = document.querySelectorAll('.device-toggle-btn');
    const desktopView = document.querySelector('.desktop-view');
    const mobileScreen = document.querySelector('.device-frame-screen');

    if (!toggleBtns || toggleBtns.length === 0) return;

    const setDeviceMode = (mode) => {
      toggleBtns.forEach(b => b.classList.toggle('active', b.dataset.device === mode));
      document.body.className = '';
      document.body.classList.add(mode === 'mobile' ? 'show-mobile-frame' : 'show-desktop-view');
      localStorage.setItem('device_mode', mode);

      if (mobileScreen && desktopView) {
        const desktopContent = desktopView.querySelector('.page-content');
        const mobileContent = mobileScreen.querySelector('.page-content');

        if (mode === 'mobile' && desktopContent && !mobileContent) {
          mobileScreen.appendChild(desktopContent);
        } else if (mode === 'desktop' && mobileContent && !desktopContent) {
          desktopView.appendChild(mobileContent);
        }
      }

      Logger.debug('Device mode switched', { mode });
    };

    toggleBtns.forEach(btn => {
      btn.addEventListener('click', () => setDeviceMode(btn.dataset.device));
    });

    const savedMode = localStorage.getItem('device_mode') || 'mobile';
    const activeBtn = document.querySelector(`[data-device="${savedMode}"]`);
    if (activeBtn) {
      setDeviceMode(savedMode);
    }
  },

  /**
   * Setup navigation bar
   */
  setupNavbar() {
    const navContainer = document.getElementById('navbar-container');
    if (!navbarComponent) return;

    const user = apiClient.getUser();
    const currentPath = window.location.pathname;

    const navbar = navbarComponent.create({
      brandName: 'TindaHub',
      links: [
        { href: '/index.html', label: 'Marketplace' },
        { href: '/store.html', label: 'My Store' },
        { href: '/products.html', label: 'Products' },
        { href: '/orders.html', label: 'Orders' },
        { href: '/wallet.html', label: 'Wallet' },
      ],
      user,
      currentPath,
      onLogout: () => authModule.handleLogout(),
    });

    // Place navbar inside the mobile device header when mobile-first
    const deviceHeader = document.querySelector('.device-frame-header');
    if (document.body.classList.contains('show-mobile-frame') && deviceHeader) {
      // Clear any existing header content then append navbar
      deviceHeader.innerHTML = '';
      deviceHeader.appendChild(navbar);
    } else if (navContainer) {
      // Fallback to top-level navbar container for desktop
      navContainer.innerHTML = '';
      navContainer.appendChild(navbar);
    }
  },

  /**
   * Initialize page-specific modules
   */
  initializePageModules() {
    const currentPage = window.location.pathname;

    // Determine which modules to initialize
    if (currentPage.includes('login')) {
      // Login page - no additional modules needed, auth.js handles it
      if (authModule) authModule.requireGuest();
    } else if (currentPage.includes('index') || currentPage === '/') {
      // Marketplace page
      if (marketplaceModule) {
        // Delay to ensure auth module is ready
        setTimeout(() => marketplaceModule.init(), 100);
      }
    } else if (currentPage.includes('products')) {
      // Products dashboard
      if (dashboardModule) {
        setTimeout(() => dashboardModule.init(), 100);
      }
    } else if (currentPage.includes('store')) {
      // Store page
      if (dashboardModule) {
        setTimeout(() => dashboardModule.init(), 100);
      }
    } else if (currentPage.includes('cart') || currentPage.includes('checkout')) {
      // Checkout
      if (checkoutModule) {
        setTimeout(() => checkoutModule.init(), 100);
      }
    } else if (currentPage.includes('orders')) {
      // Orders page
      if (ordersModule) {
        setTimeout(() => ordersModule.init(), 100);
      }
    } else if (currentPage.includes('wallet')) {
      // Wallet page
      if (walletModule) {
        setTimeout(() => walletModule.init(), 100);
      }
    }
  },

  /**
   * Check authentication status
   */
  checkAuthStatus() {
    const isAuthenticated = apiClient.isAuthenticated();
    const user = apiClient.getUser();

    Logger.debug('Authentication status', { isAuthenticated, phone: user?.phone });

    // Update UI based on auth status
    if (isAuthenticated && authModule) {
      authModule.updateUIForLoggedInUser(user);
    } else if (authModule) {
      authModule.updateUIForLoggedOutUser();
    }
  },

  /**
   * Navigate to page
   * @param {string} path - Page path
   */
  navigate(path) {
    window.location.href = path;
  },

  /**
   * Show notification
   * @param {string} message
   * @param {string} type - info, success, error, warning
   */
  notify(message, type = 'info') {
    if (!notificationComponent) return;

    notificationComponent.show({
      message,
      type,
    });
  },

  /**
   * Format currency value
   * @param {number} amount
   * @returns {string}
   */
  formatCurrency(amount) {
    return `${CONFIG.CURRENCY.SYMBOL}${parseFloat(amount).toFixed(CONFIG.CURRENCY.DECIMAL_PLACES)}`;
  },

  /**
   * Format date
   * @param {string|Date} date
   * @returns {string}
   */
  formatDate(date) {
    if (!date) return '';

    const d = new Date(date);
    return d.toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  },

  /**
   * Format time
   * @param {string|Date} date
   * @returns {string}
   */
  formatTime(date) {
    if (!date) return '';

    const d = new Date(date);
    return d.toLocaleTimeString('en-PH', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  },

  /**
   * Format datetime
   * @param {string|Date} date
   * @returns {string}
   */
  formatDateTime(date) {
    if (!date) return '';

    return `${this.formatDate(date)} ${this.formatTime(date)}`;
  },

  /**
   * Get relative time (e.g., "2 hours ago")
   * @param {string|Date} date
   * @returns {string}
   */
  getRelativeTime(date) {
    if (!date) return '';

    const d = new Date(date);
    const now = new Date();
    const seconds = Math.floor((now - d) / 1000);

    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;

    return this.formatDate(date);
  },

  /**
   * Check if user is on mobile device
   * @returns {boolean}
   */
  isMobileDevice() {
    return window.innerWidth <= 640;
  },

  /**
   * Check if user is on tablet
   * @returns {boolean}
   */
  isTablet() {
    return window.innerWidth > 640 && window.innerWidth <= 1024;
  },

  /**
   * Check if user is on desktop
   * @returns {boolean}
   */
  isDesktop() {
    return window.innerWidth > 1024;
  },

  /**
   * Debounce function
   * @param {Function} func
   * @param {number} delay
   * @returns {Function}
   */
  debounce(func, delay) {
    let timeoutId;
    return function(...args) {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => func.apply(this, args), delay);
    };
  },

  /**
   * Throttle function
   * @param {Function} func
   * @param {number} limit
   * @returns {Function}
   */
  throttle(func, limit) {
    let inThrottle;
    return function(...args) {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  },

  /**
   * Get query parameter from URL
   * @param {string} param
   * @returns {string|null}
   */
  getQueryParam(param) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(param);
  },

  /**
   * Set query parameters in URL
   * @param {object} params
   */
  setQueryParams(params) {
    const urlParams = new URLSearchParams(window.location.search);

    Object.entries(params).forEach(([key, value]) => {
      if (value === null || value === undefined) {
        urlParams.delete(key);
      } else {
        urlParams.set(key, value);
      }
    });

    const newUrl = `${window.location.pathname}?${urlParams.toString()}`;
    window.history.replaceState({}, '', newUrl);
  },

  /**
   * Export data as JSON file
   * @param {object} data
   * @param {string} filename
   */
  downloadJSON(data, filename) {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  },

  /**
   * Copy text to clipboard
   * @param {string} text
   * @returns {Promise<void>}
   */
  async copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      notificationComponent.success('Copied to clipboard');
    } catch (error) {
      Logger.error('Failed to copy to clipboard', error);
    }
  },

  /**
   * Logout user
   */
  async logout() {
    await authModule.handleLogout();
  },
};

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => TindaHubApp.init());
} else {
  TindaHubApp.init();
}

// Make app globally accessible
window.TindaHubApp = TindaHubApp;

// Export for modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TindaHubApp;
}
