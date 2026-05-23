/* ============================================================
   TINDAHUB FRONTEND - PRODUCT CARD COMPONENT FACTORY
   Interactive product card generator with image and actions
   ============================================================ */

const productCardComponent = {
  /**
   * Create product card HTML element
   * @param {object} product - Product data
   * @param {object} options - Card configuration
   * @returns {HTMLElement}
   */
  create(product, options = {}) {
    const {
      showAddToCart = true,
      showEdit = false,
      showDelete = false,
      onAddToCart = null,
      onEdit = null,
      onDelete = null,
      onSelect = null,
    } = options;

    const card = document.createElement('div');
    card.className = 'card product-card';
    card.setAttribute('data-product-id', product.id);

    // Image Section
    const imageSection = document.createElement('div');
    imageSection.className = 'product-card-image';
    imageSection.style.cssText = `
      cursor: pointer;
      background-color: var(--surface-gray);
    `;

    if (product.image) {
      const img = document.createElement('img');
      img.src = product.image;
      img.alt = product.name;
      img.style.cssText = 'width: 100%; height: 100%; object-fit: cover;';
      imageSection.appendChild(img);
    } else {
      const placeholder = document.createElement('div');
      placeholder.className = 'flex-center';
      placeholder.style.cssText = `
        width: 100%;
        height: 100%;
        background-color: var(--surface-gray);
        color: var(--text-lighter);
        font-size: 2rem;
      `;
      placeholder.innerHTML = '📦';
      imageSection.appendChild(placeholder);
    }

    // Badge
    if (product.stock > 0 || product.stock === undefined) {
      let badgeClass = 'product-card-badge';
      let badgeText = '';

      if (product.stock === 0) {
        badgeClass += ' sold-out';
        badgeText = 'Sold Out';
      } else if (product.stock < 5) {
        badgeText = `Only ${product.stock} left`;
      } else {
        badgeText = 'In Stock';
      }

      const badge = document.createElement('span');
      badge.className = badgeClass;
      badge.innerHTML = badgeText;
      imageSection.appendChild(badge);
    }

    imageSection.addEventListener('click', () => {
      if (onSelect) onSelect(product);
    });

    // Content Section
    const contentSection = document.createElement('div');
    contentSection.className = 'product-card-content';

    // Product name
    const nameEl = document.createElement('h4');
    nameEl.className = 'product-card-name';
    nameEl.innerHTML = this.sanitizeHTML(product.name);
    contentSection.appendChild(nameEl);

    // Product description
    if (product.description) {
      const descEl = document.createElement('p');
      descEl.className = 'product-card-description';
      descEl.innerHTML = this.sanitizeHTML(product.description);
      contentSection.appendChild(descEl);
    }

    // Price and stock meta
    const metaEl = document.createElement('div');
    metaEl.className = 'product-card-meta';

    const priceEl = document.createElement('div');
    priceEl.className = 'product-card-price';
    priceEl.innerHTML = `${CONFIG.CURRENCY.SYMBOL}${parseFloat(product.price).toFixed(2)}`;

    const stockEl = document.createElement('span');
    stockEl.className = 'product-card-stock';
    if (product.stock !== undefined) {
      if (product.stock === 0) {
        stockEl.textContent = 'Out of Stock';
        stockEl.style.color = 'var(--danger-color)';
      } else if (product.stock < 5) {
        stockEl.className += ' low';
        stockEl.textContent = `${product.stock} in stock`;
      } else {
        stockEl.textContent = `${product.stock} in stock`;
      }
    }

    metaEl.appendChild(priceEl);
    metaEl.appendChild(stockEl);
    contentSection.appendChild(metaEl);

    // Action buttons
    const actionsEl = document.createElement('div');
    actionsEl.className = 'product-card-actions';

    if (showAddToCart && product.stock > 0) {
      const addBtn = document.createElement('button');
      addBtn.className = 'btn btn-primary btn-sm';
      addBtn.innerHTML = '🛒 Add to Cart';
      addBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (onAddToCart) onAddToCart(product);
      });
      actionsEl.appendChild(addBtn);
    }

    if (showEdit) {
      const editBtn = document.createElement('button');
      editBtn.className = 'btn btn-secondary btn-sm';
      editBtn.innerHTML = '✏️ Edit';
      editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (onEdit) onEdit(product);
      });
      actionsEl.appendChild(editBtn);
    }

    if (showDelete) {
      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'btn btn-danger btn-sm';
      deleteBtn.innerHTML = '🗑️ Delete';
      deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (onDelete) onDelete(product);
      });
      actionsEl.appendChild(deleteBtn);
    }

    if (actionsEl.children.length > 0) {
      contentSection.appendChild(actionsEl);
    }

    // Assemble card
    card.appendChild(imageSection);
    card.appendChild(contentSection);

    return card;
  },

  /**
   * Create product card grid
   * @param {array} products - Array of products
   * @param {object} options - Configuration
   * @returns {HTMLElement}
   */
  createGrid(products, options = {}) {
    const container = document.createElement('div');
    container.className = 'row';

    if (!Array.isArray(products) || products.length === 0) {
      const emptyState = document.createElement('div');
      emptyState.className = 'col-12 text-center py-xl';
      emptyState.innerHTML = `
        <p style="font-size: 2rem; margin-bottom: var(--spacing-md);">📦</p>
        <h3>No products found</h3>
        <p class="text-light">Start adding products to your store</p>
      `;
      container.appendChild(emptyState);
      return container;
    }

    products.forEach(product => {
      const col = document.createElement('div');
      col.className = 'col-4';

      const card = this.create(product, options);
      col.appendChild(card);
      container.appendChild(col);
    });

    return container;
  },

  /**
   * Create product carousel
   * @param {array} products - Array of products
   * @param {object} options - Configuration
   * @returns {HTMLElement}
   */
  createCarousel(products, options = {}) {
    const carousel = document.createElement('div');
    carousel.className = 'carousel-container';
    carousel.style.cssText = `
      position: relative;
      overflow: hidden;
      border-radius: var(--radius-md);
    `;

    const wrapper = document.createElement('div');
    wrapper.className = 'carousel-wrapper';
    wrapper.style.cssText = `
      display: flex;
      overflow-x: auto;
      scroll-behavior: smooth;
      gap: var(--spacing-md);
      padding: var(--spacing-md);
    `;

    if (!Array.isArray(products) || products.length === 0) {
      wrapper.innerHTML = '<p class="text-center">No products available</p>';
      carousel.appendChild(wrapper);
      return carousel;
    }

    products.slice(0, 10).forEach(product => {
      const cardWrapper = document.createElement('div');
      cardWrapper.style.cssText = `
        flex: 0 0 calc(33.333% - var(--spacing-md));
        min-width: 250px;
      `;

      const card = this.create(product, options);
      cardWrapper.appendChild(card);
      wrapper.appendChild(cardWrapper);
    });

    carousel.appendChild(wrapper);
    return carousel;
  },

  /**
   * Create compact product list item
   * @param {object} product - Product data
   * @param {object} options - Configuration
   * @returns {HTMLElement}
   */
  createListItem(product, options = {}) {
    const {
      onSelect = null,
      onEdit = null,
      onDelete = null,
    } = options;

    const item = document.createElement('div');
    item.className = 'flex-between border-bottom py-md px-lg';
    item.setAttribute('data-product-id', product.id);
    item.style.cssText = `
      cursor: pointer;
      transition: background-color 0.3s ease;
      background-color: white;
    `;

    item.addEventListener('mouseenter', () => {
      item.style.backgroundColor = 'var(--surface-gray)';
    });

    item.addEventListener('mouseleave', () => {
      item.style.backgroundColor = 'white';
    });

    // Info section
    const infoSection = document.createElement('div');
    infoSection.className = 'flex-1';
    infoSection.style.marginRight = 'var(--spacing-lg)';

    const nameEl = document.createElement('h5');
    nameEl.style.margin = '0 0 var(--spacing-xs) 0';
    nameEl.innerHTML = this.sanitizeHTML(product.name);
    infoSection.appendChild(nameEl);

    const priceEl = document.createElement('p');
    priceEl.style.cssText = 'margin: 0; color: var(--primary-accent); font-weight: 600;';
    priceEl.innerHTML = `${CONFIG.CURRENCY.SYMBOL}${parseFloat(product.price).toFixed(2)}`;
    infoSection.appendChild(priceEl);

    // Stock info
    const stockEl = document.createElement('span');
    stockEl.className = 'text-sm text-light';
    if (product.stock !== undefined) {
      stockEl.textContent = product.stock > 0 
        ? `${product.stock} in stock` 
        : 'Out of stock';
    }
    infoSection.appendChild(stockEl);

    // Action buttons
    const actionsSection = document.createElement('div');
    actionsSection.className = 'flex gap-sm';

    if (onEdit) {
      const editBtn = document.createElement('button');
      editBtn.className = 'btn btn-sm btn-secondary';
      editBtn.innerHTML = '✏️';
      editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        onEdit(product);
      });
      actionsSection.appendChild(editBtn);
    }

    if (onDelete) {
      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'btn btn-sm btn-danger';
      deleteBtn.innerHTML = '🗑️';
      deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        onDelete(product);
      });
      actionsSection.appendChild(deleteBtn);
    }

    item.appendChild(infoSection);
    item.appendChild(actionsSection);

    item.addEventListener('click', () => {
      if (onSelect) onSelect(product);
    });

    return item;
  },

  /**
   * Sanitize HTML to prevent XSS
   * @param {string} html - HTML to sanitize
   * @returns {string}
   */
  sanitizeHTML(html) {
    const div = document.createElement('div');
    div.textContent = html;
    return div.innerHTML;
  },
};

// Export product card component
if (typeof module !== 'undefined' && module.exports) {
  module.exports = productCardComponent;
}
