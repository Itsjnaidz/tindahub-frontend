/* ============================================================
   TINDAHUB FRONTEND - NAVBAR COMPONENT FACTORY
   Reusable navigation block generation and context tracking
   ============================================================ */

const navbarComponent = {
  /**
   * Create navbar HTML element
   * @param {object} options - Navbar configuration
   * @returns {HTMLElement}
   */
  create(options = {}) {
    const {
      brandName = 'TindaHub',
      links = [],
      user = null,
      currentPath = '/',
      onMenuClick = null,
      onLogout = null,
    } = options;

    const navbar = document.createElement('nav');
    navbar.className = 'navbar';
    navbar.setAttribute('role', 'navigation');
    navbar.setAttribute('aria-label', 'Main navigation');

    // Navbar container
    const navbarContainer = document.createElement('div');
    navbarContainer.className = 'navbar-container flex-between px-lg py-md';

    // Left section - Brand
    const brandSection = document.createElement('div');
    brandSection.className = 'navbar-brand';

    const brandLink = document.createElement('a');
    brandLink.href = '/index.html';
    brandLink.className = 'navbar-brand-link';
    brandLink.innerHTML = `
      <span class="navbar-brand-text text-bold">${brandName}</span>
    `;

    brandSection.appendChild(brandLink);

    // Middle section - Navigation links
    const navLinks = document.createElement('div');
    navLinks.className = 'navbar-links hidden-mobile flex gap-md';

    links.forEach(link => {
      const navItem = document.createElement('a');
      navItem.href = link.href;
      navItem.className = `nav-link ${currentPath === link.href ? 'active' : ''}`;
      navItem.innerHTML = link.label;

      navLinks.appendChild(navItem);
    });

    // Right section - User menu
    const userSection = document.createElement('div');
    userSection.className = 'navbar-user flex-center gap-md';

    if (user) {
      // User info
      const userInfo = document.createElement('div');
      userInfo.className = 'user-info hidden-mobile';
      userInfo.innerHTML = `
        <span class="user-phone text-semi-bold">${user.phone}</span>
      `;

      userSection.appendChild(userInfo);

      // Logout button
      const logoutBtn = document.createElement('button');
      logoutBtn.className = 'btn btn-outline btn-sm';
      logoutBtn.innerHTML = 'Logout';
      logoutBtn.addEventListener('click', () => {
        if (onLogout) onLogout();
      });

      userSection.appendChild(logoutBtn);
    } else {
      // Login button
      const loginBtn = document.createElement('a');
      loginBtn.href = '/login.html';
      loginBtn.className = 'btn btn-primary btn-sm';
      loginBtn.innerHTML = 'Login';

      userSection.appendChild(loginBtn);
    }

    // Mobile menu button
    const mobileMenuBtn = document.createElement('button');
    mobileMenuBtn.className = 'navbar-menu-btn visible-mobile';
    mobileMenuBtn.setAttribute('aria-label', 'Toggle menu');
    mobileMenuBtn.innerHTML = '☰';
    mobileMenuBtn.addEventListener('click', () => {
      if (onMenuClick) onMenuClick();
    });

    userSection.appendChild(mobileMenuBtn);

    // Assemble navbar
    navbarContainer.appendChild(brandSection);
    navbarContainer.appendChild(navLinks);
    navbarContainer.appendChild(userSection);

    navbar.appendChild(navbarContainer);
    navbar.style.cssText = `
      background-color: white;
      border-bottom: 1px solid var(--border-color);
      box-shadow: var(--shadow-md);
      position: sticky;
      top: 0;
      z-index: 100;
    `;

    return navbar;
  },

  /**
   * Update navbar with user info
   * @param {HTMLElement} navbar - Navbar element
   * @param {object} user - User object
   */
  updateUser(navbar, user) {
    const userSection = navbar.querySelector('.navbar-user');
    if (!userSection) return;

    // Remove existing user info
    const existingInfo = userSection.querySelector('.user-info');
    if (existingInfo) existingInfo.remove();

    // Remove existing logout button
    const existingLogout = userSection.querySelector('.btn-outline');
    if (existingLogout) existingLogout.remove();

    if (user) {
      const userInfo = document.createElement('div');
      userInfo.className = 'user-info hidden-mobile';
      userInfo.innerHTML = `
        <span class="user-phone text-semi-bold">${user.phone}</span>
      `;

      const logoutBtn = document.createElement('button');
      logoutBtn.className = 'btn btn-outline btn-sm';
      logoutBtn.innerHTML = 'Logout';

      userSection.insertBefore(userInfo, userSection.querySelector('.navbar-menu-btn'));
      userSection.insertBefore(logoutBtn, userSection.querySelector('.navbar-menu-btn'));
    } else {
      const loginBtn = document.createElement('a');
      loginBtn.href = '/login.html';
      loginBtn.className = 'btn btn-primary btn-sm';
      loginBtn.innerHTML = 'Login';

      userSection.insertBefore(loginBtn, userSection.querySelector('.navbar-menu-btn'));
    }
  },

  /**
   * Set active link
   * @param {HTMLElement} navbar - Navbar element
   * @param {string} path - Current path
   */
  setActiveLink(navbar, path) {
    const links = navbar.querySelectorAll('.nav-link');
    links.forEach(link => {
      if (link.getAttribute('href') === path) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  },

  /**
   * Add navbar styles
   */
  addStyles() {
    const style = document.createElement('style');
    style.innerHTML = `
      .navbar-container {
        max-width: 1200px;
        margin: 0 auto;
        width: 100%;
      }

      .navbar-brand-text {
        font-size: 1.5rem;
        color: var(--primary-accent);
      }

      .navbar-links {
        align-items: center;
      }

      .navbar-user {
        align-items: center;
      }

      .user-info {
        padding-right: var(--spacing-lg);
        border-right: 1px solid var(--border-color);
      }

      .navbar-menu-btn {
        background: none;
        border: none;
        font-size: 1.5rem;
        cursor: pointer;
        color: var(--text-dark);
        display: none;
      }

      @media (max-width: 768px) {
        .navbar-menu-btn {
          display: block;
        }
      }
    `;
    document.head.appendChild(style);
  },
};

// Export navbar component
if (typeof module !== 'undefined' && module.exports) {
  module.exports = navbarComponent;
}
