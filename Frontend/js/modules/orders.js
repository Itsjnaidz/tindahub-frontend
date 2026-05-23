/* ============================================================
   TINDAHUB FRONTEND - ORDERS MODULE
   User order history, status tracking, and cancellation flows
   ============================================================ */

const ordersModule = {
  state: {
    orders: [],
    filterStatus: 'all',
    searchQuery: '',
    loading: false,
  },

  init() {
    Logger.debug('Initializing orders module');

    if (!authModule.requireAuth()) return;

    this.setupEventListeners();
    this.loadOrders();
  },

  setupEventListeners() {
    const searchInput = document.getElementById('orders-search');
    if (searchInput) {
      let searchTimeout;
      searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
          this.searchQuery = e.target.value;
          this.renderOrders();
        }, CONFIG.UI.DEBOUNCE_DELAY);
      });
    }

    document.querySelectorAll('[data-order-filter]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.state.filterStatus = e.target.dataset.orderFilter;
        this.renderOrders();
        document.querySelectorAll('[data-order-filter]').forEach(control => {
          control.classList.toggle('active', control.dataset.orderFilter === this.state.filterStatus);
        });
      });
    });

    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="cancel-order"]')) {
        const orderId = e.target.closest('[data-action="cancel-order"]').dataset.orderId;
        this.cancelOrder(orderId);
      }
      if (e.target.closest('[data-action="view-order"]')) {
        const orderId = e.target.closest('[data-action="view-order"]').dataset.orderId;
        const order = this.state.orders.find(item => item.id === orderId);
        if (order) {
          this.showOrderDetails(order);
        }
      }
    });
  },

  async loadOrders() {
    try {
      this.state.loading = true;
      Logger.debug('Loading orders');

      const orders = await orderAPI.getUserOrders();
      this.state.orders = orders.map(orderAPI.formatOrder.bind(orderAPI));

      this.renderOrders();
    } catch (error) {
      Logger.error('Failed to load orders', error);
      notificationComponent.error('Failed to load orders. Please try again.');
      this.showEmptyState();
    } finally {
      this.state.loading = false;
    }
  },

  renderOrders() {
    const list = document.getElementById('orders-list');
    const count = document.getElementById('orders-count');
    if (!list) return;

    const filtered = this.getFilteredOrders();

    list.innerHTML = '';
    if (count) {
      count.textContent = filtered.length;
    }

    if (!filtered || filtered.length === 0) {
      list.innerHTML = `
        <div class="card py-xl text-center">
          <h3>No orders found</h3>
          <p class="text-light">Place an order through the marketplace to see your purchase history.</p>
        </div>
      `;
      return;
    }

    filtered.forEach(order => {
      const card = this.createOrderCard(order);
      list.appendChild(card);
    });
  },

  getFilteredOrders() {
    let result = [...this.state.orders];

    if (this.state.filterStatus !== 'all') {
      result = result.filter(order => order.status === this.state.filterStatus);
    }

    if (this.searchQuery && this.searchQuery.trim().length > 0) {
      const search = this.searchQuery.toLowerCase();
      result = result.filter(order =>
        order.id.toLowerCase().includes(search) ||
        order.shippingAddress.toLowerCase().includes(search) ||
        order.statusDisplay.toLowerCase().includes(search)
      );
    }

    return result;
  },

  createOrderCard(order) {
    const card = document.createElement('div');
    card.className = 'card mb-md order-card';

    const itemsSummary = order.items.map(item => `${this.sanitizeHTML(item.name)} × ${item.quantity}`).join(', ');

    card.innerHTML = `
      <div class="card-body">
        <div class="flex-between mb-sm">
          <div>
            <h4 class="mb-1">Order #${this.sanitizeHTML(order.id)}</h4>
            <p class="text-light text-sm mb-0">${this.sanitizeHTML(order.shippingAddress)}</p>
          </div>
          <span class="badge badge-${order.statusColor}">${this.sanitizeHTML(order.statusDisplay)}</span>
        </div>
        <div class="row gap-sm mb-md">
          <div class="col-6">
            <p class="text-light text-sm">Items</p>
            <p class="text-semi-bold mb-0">${this.sanitizeHTML(itemsSummary)}</p>
          </div>
          <div class="col-3">
            <p class="text-light text-sm">Total</p>
            <p class="text-primary-accent text-semi-bold mb-0">${CONFIG.CURRENCY.SYMBOL}${order.totalAmount}</p>
          </div>
          <div class="col-3 text-right">
            <p class="text-light text-sm">Date</p>
            <p class="mb-0">${TindaHubApp.formatDate(order.createdAt)}</p>
          </div>
        </div>
        <div class="flex-between gap-sm">
          <button class="btn btn-secondary" data-action="view-order" data-order-id="${order.id}">View Details</button>
          ${order.canCancel ? `<button class="btn btn-danger" data-action="cancel-order" data-order-id="${order.id}">Cancel Order</button>` : ''}
        </div>
      </div>
    `;

    return card;
  },

  async cancelOrder(orderId) {
    const confirmed = await notificationComponent.confirm({
      title: 'Cancel Order',
      message: 'Are you sure you want to cancel this order?',
      confirmText: 'Cancel Order',
      cancelText: 'Keep Order',
      type: 'danger',
    });

    if (!confirmed) return;

    try {
      await orderAPI.cancelOrder(orderId);
      notificationComponent.success(CONFIG.SUCCESS.ORDER_CANCELLED);
      await this.loadOrders();
    } catch (error) {
      Logger.error('Failed to cancel order', error);
      notificationComponent.error(error.message || 'Could not cancel order');
    }
  },

  showOrderDetails(order) {
    const modal = document.createElement('div');
    modal.className = 'modal modal-large';
    modal.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">Order #${this.sanitizeHTML(order.id)}</h2>
        <button class="modal-close" aria-label="Close">&times;</button>
      </div>
      <div class="modal-body">
        <div class="row mb-lg">
          <div class="col-6">
            <p class="text-light text-sm">Status</p>
            <span class="badge badge-${order.statusColor}">${this.sanitizeHTML(order.statusDisplay)}</span>
          </div>
          <div class="col-6 text-right">
            <p class="text-light text-sm">Total Paid</p>
            <p class="text-primary-accent text-semi-bold mb-0">${CONFIG.CURRENCY.SYMBOL}${order.totalAmount}</p>
          </div>
        </div>
        <div class="mb-lg">
          <p class="text-light text-sm">Shipping Address</p>
          <p>${this.sanitizeHTML(order.shippingAddress)}</p>
        </div>
        <div>
          <p class="text-light text-sm mb-sm">Order Items</p>
          <ul class="list-unstyled">
            ${order.items.map(item => `<li class="mb-sm">${this.sanitizeHTML(item.name)} × ${item.quantity} • ${CONFIG.CURRENCY.SYMBOL}${parseFloat(item.price || 0).toFixed(CONFIG.CURRENCY.DECIMAL_PLACES)}</li>`).join('')}
          </ul>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary close-btn">Close</button>
      </div>
    `;

    const overlay = document.createElement('div');
    overlay.className = 'modal-backdrop active';
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const closeButtons = modal.querySelectorAll('.close-btn, .modal-close');
    closeButtons.forEach(button => {
      button.addEventListener('click', () => {
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 300);
      });
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 300);
      }
    });
  },

  showEmptyState() {
    const list = document.getElementById('orders-list');
    if (!list) return;
    list.innerHTML = `
      <div class="card py-xl text-center">
        <h3>No orders available</h3>
        <p class="text-light">Buy products from the store to populate your order history.</p>
      </div>
    `;
  },

  sanitizeHTML(html) {
    const div = document.createElement('div');
    div.textContent = html;
    return div.innerHTML;
  },
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => ordersModule.init());
} else {
  ordersModule.init();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ordersModule;
}
