/* ============================================================
   TINDAHUB FRONTEND - DASHBOARD MODULE
   Merchant product management, CRUD operations on dashboard
   ============================================================ */

const dashboardModule = {
  state: {
    products: [],
    currentProduct: null,
    loading: false,
  },

  /**
   * Initialize dashboard module
   */
  init() {
    Logger.debug('Initializing dashboard module');

    // Require merchant authentication
    if (!authModule.requireAuth()) return;

    this.setupEventListeners();
    this.loadProducts();
    this.loadAnalytics();
  },

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Create product form
    const createProductForm = document.getElementById('create-product-form');
    if (createProductForm) {
      createProductForm.addEventListener('submit', (e) => this.handleCreateProduct(e));
    }

    // Edit product form
    const editProductForm = document.getElementById('edit-product-form');
    if (editProductForm) {
      editProductForm.addEventListener('submit', (e) => this.handleUpdateProduct(e));
    }

    // Edit buttons
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="edit-product"]')) {
        const productId = e.target.closest('[data-action="edit-product"]').dataset.productId;
        this.editProduct(productId);
      }
      if (e.target.closest('[data-action="delete-product"]')) {
        const productId = e.target.closest('[data-action="delete-product"]').dataset.productId;
        this.deleteProduct(productId);
      }
    });

    // Search products
    const searchInput = document.getElementById('products-search');
    if (searchInput) {
      let searchTimeout;
      searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
          this.searchProducts(e.target.value);
        }, CONFIG.UI.DEBOUNCE_DELAY);
      });
    }

    // Tab switches
    const tabLinks = document.querySelectorAll('[data-tab]');
    tabLinks.forEach(link => {
      link.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
    });
  },

  /**
   * Load products
   */
  async loadProducts() {
    try {
      this.state.loading = true;
      Logger.debug('Loading merchant products');

      const products = await productAPI.getAllProducts();
      this.state.products = products;

      this.renderProductsTable(products);

      Logger.debug('Products loaded', { count: products.length });
    } catch (error) {
      Logger.error('Failed to load products', error);
      notificationComponent.error('Failed to load products');
    } finally {
      this.state.loading = false;
    }
  },

  /**
   * Render products table
   * @param {array} products - Products to render
   */
  renderProductsTable(products) {
    const container = document.getElementById('products-table-body');
    if (!container) return;

    container.innerHTML = '';

    if (!products || products.length === 0) {
      container.innerHTML = '<tr><td colspan="5" class="text-center py-lg text-light">No products yet. Create your first product!</td></tr>';
      return;
    }

    products.forEach(product => {
      if (productCardComponent && productCardComponent.createListItem) {
        const row = productCardComponent.createListItem(product, {
          onEdit: (p) => this.editProduct(p.id),
          onDelete: (p) => this.deleteProduct(p.id),
        });
        container.appendChild(row);
      } else {
        // Fallback to manual rendering
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${this.sanitizeHTML(product.name)}</td>
          <td>${CONFIG.CURRENCY.SYMBOL}${parseFloat(product.price).toFixed(2)}</td>
          <td>${product.stock || 0}</td>
          <td>
            <span class="badge ${product.stock > 0 ? 'success' : 'danger'}">
              ${product.stock > 0 ? 'In Stock' : 'Out'}
            </span>
          </td>
          <td>
            <button class="btn btn-sm btn-secondary" data-action="edit-product" data-product-id="${product.id}">Edit</button>
            <button class="btn btn-sm btn-danger" data-action="delete-product" data-product-id="${product.id}">Delete</button>
          </td>
        `;
        container.appendChild(row);
      }
    });
  },

  /**
   * Handle create product
   * @param {Event} event
   */
  async handleCreateProduct(event) {
    event.preventDefault();
    Logger.debug('Creating product');

    const formData = new FormData(event.target);
    const productData = {
      name: formData.get('name'),
      description: formData.get('description'),
      price: formData.get('price'),
      stock: formData.get('stock') || formData.get('inventory'),
      categoryId: formData.get('categoryId'),
      image: formData.get('image'),
    };

    // Validate
    const validation = productAPI.validateProductData(productData);
    if (!validation.valid) {
      notificationComponent.error(validation.errors.join(', '));
      return;
    }

    try {
      const submitBtn = event.target.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner sm"></span> Creating...';

      const response = await productAPI.createProduct(productData);

      notificationComponent.success(CONFIG.SUCCESS.PRODUCT_ADDED);

      // Clear form
      event.target.reset();

      // Reload products
      await this.loadProducts();
    } catch (error) {
      Logger.error('Failed to create product', error);
      notificationComponent.error(error.message || 'Failed to create product');
    } finally {
      const submitBtn = event.target.querySelector('button[type="submit"]');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Product';
    }
  },

  /**
   * Edit product
   * @param {string} productId - Product ID
   */
  async editProduct(productId) {
    try {
      Logger.debug('Loading product for edit', { productId });

      const product = await productAPI.getProductById(productId);
      this.state.currentProduct = product;

      // Populate edit form
      const editForm = document.getElementById('edit-product-form');
      if (editForm) {
        editForm.querySelector('[name="productId"]').value = product.id;
        editForm.querySelector('[name="name"]').value = product.name;
        editForm.querySelector('[name="description"]').value = product.description || '';
        editForm.querySelector('[name="price"]').value = product.price;
        editForm.querySelector('[name="stock"]').value = product.stock || 0;
        editForm.querySelector('[name="categoryId"]').value = product.categoryId || '';

        // Show edit section
        const editSection = document.getElementById('edit-product-section');
        if (editSection) {
          editSection.style.display = 'block';
          editSection.scrollIntoView({ behavior: 'smooth' });
        }
      }
    } catch (error) {
      Logger.error('Failed to load product', error);
      notificationComponent.error('Failed to load product details');
    }
  },

  /**
   * Handle update product
   * @param {Event} event
   */
  async handleUpdateProduct(event) {
    event.preventDefault();
    Logger.debug('Updating product');

    const formData = new FormData(event.target);
    const productId = formData.get('productId');
    const updateData = {
      name: formData.get('name'),
      description: formData.get('description'),
      price: formData.get('price'),
      stock: formData.get('stock'),
      categoryId: formData.get('categoryId'),
      image: formData.get('image'),
    };

    try {
      const submitBtn = event.target.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner sm"></span> Updating...';

      await productAPI.updateProduct(productId, updateData);

      notificationComponent.success(CONFIG.SUCCESS.PRODUCT_UPDATED);

      // Reset form
      document.getElementById('edit-product-section').style.display = 'none';
      this.state.currentProduct = null;

      // Reload products
      await this.loadProducts();
    } catch (error) {
      Logger.error('Failed to update product', error);
      notificationComponent.error(error.message || 'Failed to update product');
    } finally {
      const submitBtn = event.target.querySelector('button[type="submit"]');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Update Product';
    }
  },

  /**
   * Delete product
   * @param {string} productId - Product ID
   */
  async deleteProduct(productId) {
    const confirmed = await notificationComponent.confirm({
      title: 'Delete Product',
      message: 'Are you sure you want to delete this product?',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'danger',
    });

    if (!confirmed) return;

    try {
      Logger.debug('Deleting product', { productId });

      await productAPI.deleteProduct(productId);

      notificationComponent.success(CONFIG.SUCCESS.PRODUCT_DELETED);

      // Reload products
      await this.loadProducts();
    } catch (error) {
      Logger.error('Failed to delete product', error);
      notificationComponent.error(error.message || 'Failed to delete product');
    }
  },

  /**
   * Search products
   * @param {string} query - Search query
   */
  searchProducts(query) {
    Logger.debug('Searching products', { query });

    let filtered = this.state.products;

    if (query && query.trim().length > 0) {
      const lowerQuery = query.toLowerCase();
      filtered = this.state.products.filter(p =>
        p.name.toLowerCase().includes(lowerQuery) ||
        (p.description && p.description.toLowerCase().includes(lowerQuery))
      );
    }

    this.renderProductsTable(filtered);
  },

  /**
   * Load analytics
   */
  async loadAnalytics() {
    try {
      Logger.debug('Loading analytics');

      const analytics = await apiClient.get(CONFIG.ENDPOINTS.ANALYTICS_MERCHANT);

      // Update stats displays
      const statElements = {
        'stat-total-sales': `${CONFIG.CURRENCY.SYMBOL}${parseFloat(analytics.totalSales).toFixed(2)}`,
        'stat-total-orders': analytics.totalOrders,
        'stat-total-products': analytics.totalProducts,
        'stat-total-customers': analytics.totalCustomers,
      };

      Object.entries(statElements).forEach(([id, value]) => {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
      });
    } catch (error) {
      Logger.warn('Failed to load analytics', { error: error.message });
    }
  },

  /**
   * Switch tab
   * @param {string} tabName - Tab name
   */
  switchTab(tabName) {
    Logger.debug('Switching tab', { tab: tabName });

    // Hide all tabs
    document.querySelectorAll('[data-tab-content]').forEach(tab => {
      tab.style.display = 'none';
    });

    // Show selected tab
    const tab = document.getElementById(`tab-${tabName}`);
    if (tab) tab.style.display = 'block';

    // Update active tab link
    document.querySelectorAll('[data-tab]').forEach(link => {
      link.classList.toggle('active', link.dataset.tab === tabName);
    });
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
  document.addEventListener('DOMContentLoaded', () => dashboardModule.init());
} else {
  dashboardModule.init();
}

// Export dashboard module
if (typeof module !== 'undefined' && module.exports) {
  module.exports = dashboardModule;
}
