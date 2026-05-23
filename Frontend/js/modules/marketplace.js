/* ============================================================
   TINDAHUB FRONTEND - MARKETPLACE MODULE
   Catalog loading, product browsing, cart interactions
   ============================================================ */

const marketplaceModule = {
  state: {
    products: [],
    cart: { items: [], total: 0 },
    loading: false,
    currentFilter: 'all',
  },

  /**
   * Initialize marketplace module
   */
  init() {
    Logger.debug('Initializing marketplace module');
    
    this.setupEventListeners();
    this.loadProducts();
  },

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Add to cart buttons
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="add-to-cart"]')) {
        const productId = e.target.closest('[data-action="add-to-cart"]').dataset.productId;
        this.handleAddToCart(productId);
      }
    });

    // Filter buttons
    const filterBtns = document.querySelectorAll('[data-filter]');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const filter = e.target.dataset.filter;
        this.applyFilter(filter);
      });
    });

    // Search input
    const searchInput = document.getElementById('product-search');
    if (searchInput) {
      let searchTimeout;
      searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
          this.searchProducts(e.target.value);
        }, CONFIG.UI.DEBOUNCE_DELAY);
      });
    }

    // Sort dropdown
    const sortSelect = document.getElementById('product-sort');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        this.sortProducts(e.target.value);
      });
    }
  },

  /**
   * Load products from API
   */
  async loadProducts() {
    try {
      this.state.loading = true;
      this.showLoadingState();

      Logger.debug('Loading products');

      const products = await productAPI.getAllProducts();
      this.state.products = products;

      Logger.debug('Products loaded', { count: products.length });

      this.renderProducts(products);
      this.updateProductCount();
    } catch (error) {
      Logger.error('Failed to load products', error);
      notificationComponent.error('Failed to load products. Please try again.');
      this.showEmptyState();
    } finally {
      this.state.loading = false;
    }
  },

  /**
   * Render products to grid
   * @param {array} products - Products to render
   */
  renderProducts(products) {
    const container = document.getElementById('products-grid');
    if (!container) return;

    container.innerHTML = '';

    if (!products || products.length === 0) {
      this.showEmptyState();
      return;
    }

    // Use product card component to render grid
    if (productCardComponent) {
      const grid = productCardComponent.createGrid(products, {
        showAddToCart: true,
        onAddToCart: (product) => this.handleAddToCart(product.id),
        onSelect: (product) => this.showProductDetails(product),
      });
      container.appendChild(grid);
    }
  },

  /**
   * Handle add to cart
   * @param {string} productId - Product ID
   */
  async handleAddToCart(productId) {
    try {
      if (!authModule.requireAuth()) return;

      Logger.debug('Adding to cart', { productId });

      // Find product
      const product = this.state.products.find(p => p.id === productId);
      if (!product) {
        notificationComponent.error('Product not found');
        return;
      }

      // Show quantity prompt
      const quantity = await notificationComponent.prompt({
        title: 'Add to Cart',
        message: `Add ${product.name} to cart. How many?`,
        placeholder: '1',
        okText: 'Add',
      });

      if (!quantity || parseInt(quantity) <= 0) {
        return;
      }

      const qty = parseInt(quantity);

      // Check stock
      if (product.stock && qty > product.stock) {
        notificationComponent.error(`Only ${product.stock} items available`);
        return;
      }

      // Add to cart via API
      await cartAPI.addToCart(productId, qty);

      notificationComponent.success(`${product.name} added to cart!`);

      // Reload cart
      this.loadCart();
    } catch (error) {
      Logger.error('Failed to add to cart', error);
      notificationComponent.error(error.message || 'Failed to add item to cart');
    }
  },

  /**
   * Load user's cart
   */
  async loadCart() {
    try {
      Logger.debug('Loading cart');

      const cart = await cartAPI.getCart();
      this.state.cart = cartAPI.formatCart(cart);

      this.updateCartUI();

      Logger.debug('Cart loaded', { itemCount: this.state.cart.itemCount });
    } catch (error) {
      Logger.error('Failed to load cart', error);
    }
  },

  /**
   * Update cart UI elements
   */
  updateCartUI() {
    // Update cart badge
    const cartBadge = document.getElementById('cart-badge');
    if (cartBadge) {
      cartBadge.textContent = this.state.cart.itemCount;
      cartBadge.style.display = this.state.cart.itemCount > 0 ? 'block' : 'none';
    }

    // Update cart total
    const cartTotal = document.getElementById('cart-total');
    if (cartTotal) {
      cartTotal.textContent = `${CONFIG.CURRENCY.SYMBOL}${this.state.cart.total}`;
    }

    // Update cart item count
    const cartCount = document.getElementById('cart-count');
    if (cartCount) {
      cartCount.textContent = this.state.cart.itemCount;
    }
  },

  /**
   * Apply filter to products
   * @param {string} filter - Filter type
   */
  applyFilter(filter) {
    Logger.debug('Applying filter', { filter });

    this.state.currentFilter = filter;

    let filtered = this.state.products;

    switch (filter) {
      case 'in-stock':
        filtered = this.state.products.filter(p => p.stock > 0);
        break;
      case 'out-of-stock':
        filtered = this.state.products.filter(p => !p.stock || p.stock === 0);
        break;
      case 'low-stock':
        filtered = this.state.products.filter(p => p.stock > 0 && p.stock < 5);
        break;
    }

    this.renderProducts(filtered);

    // Update active filter button
    document.querySelectorAll('[data-filter]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === filter);
    });
  },

  /**
   * Search products
   * @param {string} query - Search query
   */
  searchProducts(query) {
    Logger.debug('Searching products', { query });

    if (!query || query.trim().length === 0) {
      this.renderProducts(this.state.products);
      return;
    }

    const lowerQuery = query.toLowerCase();
    const filtered = this.state.products.filter(p =>
      p.name.toLowerCase().includes(lowerQuery) ||
      (p.description && p.description.toLowerCase().includes(lowerQuery))
    );

    this.renderProducts(filtered);
  },

  /**
   * Sort products
   * @param {string} sortBy - Sort field
   */
  sortProducts(sortBy) {
    Logger.debug('Sorting products', { sortBy });

    let sorted = [...this.state.products];

    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
        break;
      case 'price-desc':
        sorted.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
        break;
      case 'name-asc':
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'name-desc':
        sorted.sort((a, b) => b.name.localeCompare(a.name));
        break;
      case 'newest':
        sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        break;
    }

    this.renderProducts(sorted);
  },

  /**
   * Show product details modal
   * @param {object} product - Product object
   */
  async showProductDetails(product) {
    Logger.debug('Showing product details', { productId: product.id });

    const overlay = document.createElement('div');
    overlay.className = 'modal-backdrop active';

    const modal = document.createElement('div');
    modal.className = 'modal modal-medium';

    const formattedProduct = productAPI.formatProductData(product);

    modal.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">${this.sanitizeHTML(product.name)}</h2>
        <button class="modal-close" aria-label="Close">&times;</button>
      </div>
      <div class="modal-body">
        ${product.image ? `<img src="${product.image}" alt="${this.sanitizeHTML(product.name)}" style="width: 100%; max-height: 300px; object-fit: cover; border-radius: var(--radius-md); margin-bottom: var(--spacing-lg);">` : ''}
        <div class="mb-lg">
          <h4 class="mb-md">Description</h4>
          <p>${this.sanitizeHTML(product.description || 'No description available')}</p>
        </div>
        <div class="row mb-lg">
          <div class="col-6">
            <p class="text-light text-sm">Price</p>
            <h4 class="text-primary-accent">${CONFIG.CURRENCY.SYMBOL}${parseFloat(product.price).toFixed(2)}</h4>
          </div>
          <div class="col-6">
            <p class="text-light text-sm">Stock</p>
            <h4>${product.stock || 0} available</h4>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary close-btn">Close</button>
        ${product.stock > 0 ? '<button class="btn btn-primary add-cart-btn">Add to Cart</button>' : '<button class="btn btn-secondary" disabled>Out of Stock</button>'}
      </div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    // Close handlers
    const closeBtn = modal.querySelector('.close-btn');
    const modalCloseBtn = modal.querySelector('.modal-close');
    const addCartBtn = modal.querySelector('.add-cart-btn');

    closeBtn.addEventListener('click', () => {
      overlay.classList.remove('active');
      setTimeout(() => overlay.remove(), 300);
    });

    modalCloseBtn.addEventListener('click', () => {
      overlay.classList.remove('active');
      setTimeout(() => overlay.remove(), 300);
    });

    if (addCartBtn) {
      addCartBtn.addEventListener('click', () => {
        this.handleAddToCart(product.id);
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 300);
      });
    }

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 300);
      }
    });
  },

  /**
   * Update product count display
   */
  updateProductCount() {
    const countEl = document.getElementById('products-count');
    if (countEl) {
      countEl.textContent = this.state.products.length;
    }
  },

  /**
   * Show loading state
   */
  showLoadingState() {
    const container = document.getElementById('products-grid');
    if (!container) return;

    container.innerHTML = '';
    const loader = notificationComponent.createSpinner('Loading products...');
    container.appendChild(loader);
  },

  /**
   * Show empty state
   */
  showEmptyState() {
    const container = document.getElementById('products-grid');
    if (!container) return;

    container.innerHTML = `
      <div class="col-12 text-center py-xl">
        <p style="font-size: 3rem; margin-bottom: var(--spacing-md);">🛍️</p>
        <h3>No products available</h3>
        <p class="text-light">Check back soon for new products</p>
      </div>
    `;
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
  document.addEventListener('DOMContentLoaded', () => {
    if (authModule.requireAuth()) {
      marketplaceModule.init();
    }
  });
} else {
  if (authModule.requireAuth()) {
    marketplaceModule.init();
  }
}

// Export marketplace module
if (typeof module !== 'undefined' && module.exports) {
  module.exports = marketplaceModule;
}
