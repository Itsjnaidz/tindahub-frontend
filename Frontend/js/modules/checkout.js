/* ============================================================
   TINDAHUB FRONTEND - CHECKOUT MODULE
   Cart review, payment processing, order creation
   ============================================================ */

const checkoutModule = {
  state: {
    cart: { items: [], total: 0 },
    currentOrder: null,
    paymentMethod: CONFIG.PAYMENT_METHODS.GCASH,
  },

  /**
   * Initialize checkout module
   */
  init() {
    Logger.debug('Initializing checkout module');

    if (!authModule.requireAuth()) return;

    this.setupEventListeners();
    this.loadCart();
  },

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Payment method selection
    const paymentMethods = document.querySelectorAll('[name="payment-method"]');
    paymentMethods.forEach(method => {
      method.addEventListener('change', (e) => this.selectPaymentMethod(e.target.value));
    });

    // Checkout form
    const checkoutForm = document.getElementById('checkout-form');
    if (checkoutForm) {
      checkoutForm.addEventListener('submit', (e) => this.handleCheckout(e));
    }

    // Continue shopping
    const continueShopping = document.querySelector('[data-action="continue-shopping"]');
    if (continueShopping) {
      continueShopping.addEventListener('click', () => {
        window.location.href = '/index.html';
      });
    }

    // Clear cart
    const clearCart = document.querySelector('[data-action="clear-cart"]');
    if (clearCart) {
      clearCart.addEventListener('click', () => this.handleClearCart());
    }

    // Remove cart items
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="remove-item"]')) {
        const itemId = e.target.closest('[data-action="remove-item"]').dataset.itemId;
        this.removeCartItem(itemId);
      }
    });

    // Update quantities
    document.addEventListener('input', (e) => {
      if (e.target.classList.contains('quantity-input')) {
        const itemId = e.target.dataset.itemId;
        const newQty = parseInt(e.target.value);
        this.updateCartItemQuantity(itemId, newQty);
      }
    });
  },

  /**
   * Load cart
   */
  async loadCart() {
    try {
      Logger.debug('Loading cart for checkout');

      const cart = await cartAPI.getCart();
      this.state.cart = cartAPI.formatCart(cart);

      this.renderCart();

      if (this.state.cart.isEmpty) {
        this.showEmptyCart();
      }
    } catch (error) {
      Logger.error('Failed to load cart', error);
      notificationComponent.error('Failed to load cart');
    }
  },

  /**
   * Render cart display
   */
  renderCart() {
    const cartContainer = document.getElementById('cart-items-list');
    if (!cartContainer) return;

    cartContainer.innerHTML = '';

    if (this.state.cart.isEmpty) {
      this.showEmptyCart();
      return;
    }

    this.state.cart.items.forEach(item => {
      const itemEl = document.createElement('div');
      itemEl.className = 'card mb-md';
      itemEl.innerHTML = `
        <div class="card-body">
          <div class="flex-between mb-md">
            <div>
              <h5 class="mb-sm">${this.sanitizeHTML(item.name)}</h5>
              <p class="text-light text-sm mb-0">${this.sanitizeHTML(item.description || '')}</p>
            </div>
            <button class="btn btn-sm btn-danger" data-action="remove-item" data-item-id="${item.id}">Remove</button>
          </div>
          <div class="flex-between">
            <div class="flex gap-md">
              <div>
                <label class="text-light text-sm">Quantity</label>
                <input type="number" min="1" max="${item.stock}" class="quantity-input" data-item-id="${item.id}" value="${item.quantity}" style="width: 60px;">
              </div>
              <div>
                <label class="text-light text-sm">Price</label>
                <p class="text-semi-bold mb-0">${CONFIG.CURRENCY.SYMBOL}${item.price}</p>
              </div>
            </div>
            <div>
              <label class="text-light text-sm">Total</label>
              <p class="text-semi-bold text-primary-accent mb-0">${CONFIG.CURRENCY.SYMBOL}${item.total}</p>
            </div>
          </div>
        </div>
      `;

      cartContainer.appendChild(itemEl);
    });

    // Update totals
    const totalEl = document.getElementById('cart-total-amount');
    if (totalEl) {
      totalEl.textContent = `${CONFIG.CURRENCY.SYMBOL}${this.state.cart.total}`;
    }
  },

  /**
   * Update cart item quantity
   * @param {string} itemId - Cart item ID
   * @param {number} quantity - New quantity
   */
  async updateCartItemQuantity(itemId, quantity) {
    try {
      if (quantity <= 0) {
        this.removeCartItem(itemId);
        return;
      }

      Logger.debug('Updating cart item quantity', { itemId, quantity });

      await cartAPI.updateCartItem(itemId, quantity);

      // Reload cart
      await this.loadCart();
    } catch (error) {
      Logger.error('Failed to update cart item', error);
      notificationComponent.error('Failed to update item quantity');
    }
  },

  /**
   * Remove cart item
   * @param {string} itemId - Cart item ID
   */
  async removeCartItem(itemId) {
    try {
      Logger.debug('Removing cart item', { itemId });

      await cartAPI.removeFromCart(itemId);

      // Reload cart
      await this.loadCart();

      notificationComponent.success(CONFIG.SUCCESS.ITEM_REMOVED_FROM_CART);
    } catch (error) {
      Logger.error('Failed to remove cart item', error);
      notificationComponent.error('Failed to remove item');
    }
  },

  /**
   * Clear entire cart
   */
  async handleClearCart() {
    const confirmed = await notificationComponent.confirm({
      title: 'Clear Cart',
      message: 'Are you sure you want to clear your entire cart?',
      confirmText: 'Clear',
      cancelText: 'Cancel',
      type: 'warning',
    });

    if (!confirmed) return;

    try {
      await cartAPI.clearCart();

      // Reload cart
      await this.loadCart();

      notificationComponent.success(CONFIG.SUCCESS.CART_CLEARED);
    } catch (error) {
      Logger.error('Failed to clear cart', error);
      notificationComponent.error('Failed to clear cart');
    }
  },

  /**
   * Select payment method
   * @param {string} method - Payment method
   */
  selectPaymentMethod(method) {
    Logger.debug('Selecting payment method', { method });

    this.state.paymentMethod = method;

    // Show/hide payment method details
    const gcashDetails = document.getElementById('gcash-details');
    const mayaDetails = document.getElementById('maya-details');

    if (gcashDetails) {
      gcashDetails.style.display = method === CONFIG.PAYMENT_METHODS.GCASH ? 'block' : 'none';
    }

    if (mayaDetails) {
      mayaDetails.style.display = method === CONFIG.PAYMENT_METHODS.MAYA ? 'block' : 'none';
    }
  },

  /**
   * Handle checkout process
   * @param {Event} event
   */
  async handleCheckout(event) {
    event.preventDefault();
    Logger.debug('Processing checkout');

    // Validate cart
    if (this.state.cart.isEmpty) {
      notificationComponent.error('Your cart is empty');
      return;
    }

    const formData = new FormData(event.target);
    const shippingAddress = formData.get('shipping-address');

    if (!shippingAddress || shippingAddress.trim().length === 0) {
      notificationComponent.error('Shipping address is required');
      return;
    }

    try {
      const submitBtn = event.target.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner sm"></span> Processing...';

      // Create order
      const orderData = {
        items: this.state.cart.items.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        shippingAddress,
        totalAmount: parseFloat(this.state.cart.total),
        merchantId: 'merchant-123', // Would come from user data in real app
      };

      const order = await orderAPI.createOrder(orderData);
      this.state.currentOrder = order;

      // Process payment
      const paymentData = {
        orderId: order.order.id,
        amount: order.order.total_amount,
      };

      if (this.state.paymentMethod === CONFIG.PAYMENT_METHODS.GCASH) {
        paymentData.gcashNumber = formData.get('gcash-number');
        await paymentAPI.processGCashPayment(paymentData);
      } else {
        paymentData.cardToken = formData.get('maya-token');
        await paymentAPI.processMayaPayment(paymentData);
      }

      // Clear cart
      await cartAPI.clearCart();

      notificationComponent.success(CONFIG.SUCCESS.PAYMENT_COMPLETED, 'Order Placed');

      // Redirect to orders page
      setTimeout(() => {
        window.location.href = '/orders.html';
      }, 2000);
    } catch (error) {
      Logger.error('Checkout failed', error);
      notificationComponent.error(error.message || 'Checkout failed. Please try again.');
    } finally {
      const submitBtn = event.target.querySelector('button[type="submit"]');
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Complete Payment';
    }
  },

  /**
   * Show empty cart message
   */
  showEmptyCart() {
    const cartContainer = document.getElementById('cart-items-list');
    if (cartContainer) {
      cartContainer.innerHTML = `
        <div class="card">
          <div class="card-body text-center py-xl">
            <p style="font-size: 2.5rem; margin-bottom: var(--spacing-md);">🛒</p>
            <h3>Your cart is empty</h3>
            <p class="text-light mb-lg">Add items to your cart to proceed with checkout</p>
            <a href="/index.html" class="btn btn-primary">Continue Shopping</a>
          </div>
        </div>
      `;
    }

    // Hide checkout form
    const checkoutForm = document.getElementById('checkout-form');
    if (checkoutForm) {
      checkoutForm.style.display = 'none';
    }
  },

  /**
   * Sanitize HTML
   * @param {string} html
   * @returns {string}
   */
  sanitizeHTML(html) {
    const div = document.createElement('div');
    div.textContent = html;
    return div.innerHTML;
  },
};

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => checkoutModule.init());
} else {
  checkoutModule.init();
}

// Export checkout module
if (typeof module !== 'undefined' && module.exports) {
  module.exports = checkoutModule;
}
