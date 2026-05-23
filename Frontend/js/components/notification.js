/* ============================================================
   TINDAHUB FRONTEND - NOTIFICATION/TOAST COMPONENT FACTORY
   Floating toast message factory for system feedback
   ============================================================ */

const notificationComponent = {
  /**
   * Get or create toast container
   * @returns {HTMLElement}
   */
  getContainer() {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    return container;
  },

  /**
   * Create toast element
   * @param {object} options - Toast configuration
   * @returns {HTMLElement}
   */
  createToast(options = {}) {
    const {
      title = '',
      message = '',
      type = 'info', // info, success, error, warning
      duration = CONFIG.UI.TOAST_DURATION,
      onClose = null,
    } = options;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    // Icon mapping
    const icons = {
      info: 'ℹ️',
      success: '✓',
      error: '✕',
      warning: '⚠',
    };

    // Create content
    toast.innerHTML = `
      <div class="toast-icon">${icons[type] || icons.info}</div>
      <div class="toast-content">
        ${title ? `<h5 class="toast-title">${this.sanitizeText(title)}</h5>` : ''}
        <p class="toast-message">${this.sanitizeText(message)}</p>
      </div>
      <button class="toast-close" aria-label="Close notification">×</button>
    `;

    // Close button handler
    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => {
      this.removeToast(toast, onClose);
    });

    // Auto-close timer
    if (duration > 0) {
      setTimeout(() => {
        if (document.body.contains(toast)) {
          this.removeToast(toast, onClose);
        }
      }, duration);
    }

    return toast;
  },

  /**
   * Show toast notification
   * @param {object} options - Toast configuration
   */
  show(options = {}) {
    const {
      title = '',
      message = 'Notification',
      type = 'info',
      duration = CONFIG.UI.TOAST_DURATION,
      onClose = null,
    } = options;

    const toast = this.createToast({
      title,
      message,
      type,
      duration,
      onClose,
    });

    const container = this.getContainer();
    container.appendChild(toast);

    // Trigger animation
    setTimeout(() => {
      toast.style.animation = 'slideInRight 0.3s ease';
    }, 10);

    return toast;
  },

  /**
   * Show success toast
   * @param {string} message - Notification message
   * @param {string} title - Optional title
   * @param {number} duration - Auto-close duration
   */
  success(message, title = 'Success', duration = CONFIG.UI.TOAST_DURATION) {
    return this.show({
      title,
      message,
      type: 'success',
      duration,
    });
  },

  /**
   * Show error toast
   * @param {string} message - Notification message
   * @param {string} title - Optional title
   * @param {number} duration - Auto-close duration
   */
  error(message, title = 'Error', duration = CONFIG.UI.TOAST_DURATION) {
    return this.show({
      title,
      message,
      type: 'error',
      duration,
    });
  },

  /**
   * Show warning toast
   * @param {string} message - Notification message
   * @param {string} title - Optional title
   * @param {number} duration - Auto-close duration
   */
  warning(message, title = 'Warning', duration = CONFIG.UI.TOAST_DURATION) {
    return this.show({
      title,
      message,
      type: 'warning',
      duration,
    });
  },

  /**
   * Show info toast
   * @param {string} message - Notification message
   * @param {string} title - Optional title
   * @param {number} duration - Auto-close duration
   */
  info(message, title = 'Info', duration = CONFIG.UI.TOAST_DURATION) {
    return this.show({
      title,
      message,
      type: 'info',
      duration,
    });
  },

  /**
   * Remove toast with animation
   * @param {HTMLElement} toast - Toast element
   * @param {function} callback - Callback after removal
   */
  removeToast(toast, callback = null) {
    toast.classList.add('hidden');
    toast.style.animation = 'slideOutRight 0.3s ease';

    setTimeout(() => {
      if (document.body.contains(toast)) {
        toast.remove();
      }
      if (callback) callback();
    }, 300);
  },

  /**
   * Clear all toasts
   */
  clearAll() {
    const container = this.getContainer();
    const toasts = container.querySelectorAll('.toast');
    toasts.forEach(toast => {
      this.removeToast(toast);
    });
  },

  /**
   * Sanitize text to prevent XSS
   * @param {string} text - Text to sanitize
   * @returns {string}
   */
  sanitizeText(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  /**
   * Create alert element (non-auto-dismiss)
   * @param {object} options - Alert configuration
   * @returns {HTMLElement}
   */
  createAlert(options = {}) {
    const {
      title = '',
      message = '',
      type = 'info', // success, error, warning, info
      dismissible = true,
      onDismiss = null,
    } = options;

    const alert = document.createElement('div');
    alert.className = `alert ${type}`;
    alert.role = 'alert';

    let html = '';
    if (title) {
      html += `<h5 class="alert-title">${this.sanitizeText(title)}</h5>`;
    }
    html += `<p class="alert-message">${this.sanitizeText(message)}</p>`;

    if (dismissible) {
      html += '<button class="alert-close" aria-label="Close alert">×</button>';
    }

    alert.innerHTML = html;

    if (dismissible) {
      const closeBtn = alert.querySelector('.alert-close');
      closeBtn.addEventListener('click', () => {
        alert.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
          alert.remove();
          if (onDismiss) onDismiss();
        }, 300);
      });
    }

    return alert;
  },

  /**
   * Create loading spinner
   * @param {string} message - Loading message
   * @returns {HTMLElement}
   */
  createSpinner(message = 'Loading...') {
    const spinner = document.createElement('div');
    spinner.className = 'flex-center flex-col gap-md py-xl';

    const spinnerEl = document.createElement('div');
    spinnerEl.className = 'spinner';

    const messageEl = document.createElement('p');
    messageEl.className = 'text-center text-light';
    messageEl.textContent = message;

    spinner.appendChild(spinnerEl);
    spinner.appendChild(messageEl);

    return spinner;
  },

  /**
   * Show confirm dialog
   * @param {object} options - Dialog configuration
   * @returns {Promise<boolean>}
   */
  confirm(options = {}) {
    return new Promise((resolve) => {
      const {
        title = 'Confirm',
        message = 'Are you sure?',
        confirmText = 'Confirm',
        cancelText = 'Cancel',
        type = 'warning',
      } = options;

      const overlay = document.createElement('div');
      overlay.className = 'modal-backdrop active';

      const modal = document.createElement('div');
      modal.className = 'modal modal-small';

      modal.innerHTML = `
        <div class="modal-header">
          <h3 class="modal-title">${this.sanitizeText(title)}</h3>
        </div>
        <div class="modal-body">
          <p>${this.sanitizeText(message)}</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary cancel-btn">${this.sanitizeText(cancelText)}</button>
          <button class="btn btn-${type === 'danger' ? 'danger' : 'primary'} confirm-btn">${this.sanitizeText(confirmText)}</button>
        </div>
      `;

      overlay.appendChild(modal);
      document.body.appendChild(overlay);

      const confirmBtn = modal.querySelector('.confirm-btn');
      const cancelBtn = modal.querySelector('.cancel-btn');

      const closeDialog = (result) => {
        overlay.classList.remove('active');
        setTimeout(() => {
          overlay.remove();
          resolve(result);
        }, 300);
      };

      confirmBtn.addEventListener('click', () => closeDialog(true));
      cancelBtn.addEventListener('click', () => closeDialog(false));
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeDialog(false);
      });
    });
  },

  /**
   * Show prompt dialog
   * @param {object} options - Dialog configuration
   * @returns {Promise<string|null>}
   */
  prompt(options = {}) {
    return new Promise((resolve) => {
      const {
        title = 'Enter value',
        message = '',
        placeholder = '',
        okText = 'OK',
        cancelText = 'Cancel',
      } = options;

      const overlay = document.createElement('div');
      overlay.className = 'modal-backdrop active';

      const modal = document.createElement('div');
      modal.className = 'modal modal-small';

      modal.innerHTML = `
        <div class="modal-header">
          <h3 class="modal-title">${this.sanitizeText(title)}</h3>
        </div>
        <div class="modal-body">
          ${message ? `<p>${this.sanitizeText(message)}</p>` : ''}
          <input type="text" class="form-input w-full" placeholder="${this.sanitizeText(placeholder)}" />
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary cancel-btn">${this.sanitizeText(cancelText)}</button>
          <button class="btn btn-primary ok-btn">${this.sanitizeText(okText)}</button>
        </div>
      `;

      overlay.appendChild(modal);
      document.body.appendChild(overlay);

      const input = modal.querySelector('input');
      const okBtn = modal.querySelector('.ok-btn');
      const cancelBtn = modal.querySelector('.cancel-btn');

      input.focus();

      const closeDialog = (result) => {
        overlay.classList.remove('active');
        setTimeout(() => {
          overlay.remove();
          resolve(result);
        }, 300);
      };

      okBtn.addEventListener('click', () => closeDialog(input.value || null));
      cancelBtn.addEventListener('click', () => closeDialog(null));
      input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') closeDialog(input.value || null);
      });
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeDialog(null);
      });
    });
  },
};

// Export notification component
if (typeof module !== 'undefined' && module.exports) {
  module.exports = notificationComponent;
}
