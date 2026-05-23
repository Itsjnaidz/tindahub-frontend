/* ============================================================
   TINDAHUB FRONTEND - CART API MODULE
   Add, retrieve, update, delete cart items
   ============================================================ */

const cartAPI = {
  /**
   * Get local cart from storage
   * @returns {object} - Cart object with items and total
   */
  getLocalCart() {
    try {
      const cartString = localStorage.getItem(CONFIG.STORAGE.CART);
      return cartString ? JSON.parse(cartString) : { items: [], total: 0 };
    } catch (error) {
      Logger.warn('Failed to retrieve local cart', { error: error.message });
      return { items: [], total: 0 };
    }
  },

  /**
   * Save local cart to storage
   * @param {object} cart - Cart object
   */
  saveLocalCart(cart) {
    try {
      localStorage.setItem(CONFIG.STORAGE.CART, JSON.stringify(cart));
      Logger.debug('Local cart saved');
    } catch (error) {
      Logger.error('Failed to save local cart', { error: error.message });
    }
  },

  /**
   * Add item to cart
   * @param {string} productId - Product ID
   * @param {number} quantity - Quantity to add
   * @returns {Promise<object>}
   */
  async addToCart(productId, quantity) {
    try {
      Logger.debug('Adding item to cart', { productId, quantity });

      if (!productId || quantity <= 0) {
        throw new Error('Invalid product ID or quantity');
      }

      const response = await apiClient.post(
        CONFIG.ENDPOINTS.CART_ADD,
        { productId, quantity }
      );

      Logger.info(CONFIG.SUCCESS.ITEM_ADDED_TO_CART);
      return response;
    } catch (error) {
      Logger.error('Failed to add item to cart', { error: error.message });
      throw error;
    }
  },

  /**
   * Get user's cart
   * @returns {Promise<object>}
   */
  async getCart() {
    try {
      Logger.debug('Fetching cart');

      const response = await apiClient.get(CONFIG.ENDPOINTS.CART_GET);

      Logger.debug('Cart fetched successfully', { itemCount: response.items?.length || 0 });
      return response;
    } catch (error) {
      Logger.error('Failed to fetch cart', { error: error.message });
      throw error;
    }
  },

  /**
   * Update cart item quantity
   * @param {string} cartItemId - Cart item ID
   * @param {number} quantity - New quantity
   * @returns {Promise<object>}
   */
  async updateCartItem(cartItemId, quantity) {
    try {
      Logger.debug('Updating cart item', { cartItemId, quantity });

      if (!cartItemId || quantity <= 0) {
        throw new Error('Invalid cart item ID or quantity');
      }

      const endpoint = apiClient.interpolateURL(CONFIG.ENDPOINTS.CART_UPDATE, { cartItemId });
      const response = await apiClient.put(endpoint, { quantity });

      Logger.debug('Cart item updated');
      return response;
    } catch (error) {
      Logger.error('Failed to update cart item', { error: error.message });
      throw error;
    }
  },

  /**
   * Remove item from cart
   * @param {string} cartItemId - Cart item ID
   * @returns {Promise<object>}
   */
  async removeFromCart(cartItemId) {
    try {
      Logger.debug('Removing item from cart', { cartItemId });

      if (!cartItemId) {
        throw new Error('Invalid cart item ID');
      }

      const endpoint = apiClient.interpolateURL(CONFIG.ENDPOINTS.CART_DELETE_ITEM, { cartItemId });
      const response = await apiClient.delete(endpoint);

      Logger.info(CONFIG.SUCCESS.ITEM_REMOVED_FROM_CART);
      return response;
    } catch (error) {
      Logger.error('Failed to remove item from cart', { error: error.message });
      throw error;
    }
  },

  /**
   * Clear entire cart
   * @returns {Promise<object>}
   */
  async clearCart() {
    try {
      Logger.debug('Clearing cart');

      const response = await apiClient.delete(CONFIG.ENDPOINTS.CART_DELETE_ALL);

      Logger.info(CONFIG.SUCCESS.CART_CLEARED);
      return response;
    } catch (error) {
      Logger.error('Failed to clear cart', { error: error.message });
      throw error;
    }
  },

  /**
   * Calculate cart total
   * @param {array} items - Cart items
   * @returns {number}
   */
  calculateTotal(items) {
    if (!Array.isArray(items)) return 0;

    return items.reduce((total, item) => {
      const itemPrice = item.product?.price || item.price || 0;
      const itemQuantity = item.quantity || 0;
      return total + (itemPrice * itemQuantity);
    }, 0);
  },

  /**
   * Format cart item for display
   * @param {object} item - Cart item
   * @returns {object}
   */
  formatCartItem(item) {
    const product = item.product || {};
    const itemPrice = parseFloat(product.price || 0);
    const itemQuantity = parseInt(item.quantity || 0);
    const itemTotal = itemPrice * itemQuantity;

    return {
      id: item.id,
      productId: item.product_id || item.productId,
      name: product.name || 'Unknown Product',
      description: product.description,
      image: product.image,
      price: itemPrice.toFixed(CONFIG.CURRENCY.DECIMAL_PLACES),
      quantity: itemQuantity,
      total: itemTotal.toFixed(CONFIG.CURRENCY.DECIMAL_PLACES),
      stock: product.stock || 0,
    };
  },

  /**
   * Format cart for display
   * @param {object} cart - Cart object
   * @returns {object}
   */
  formatCart(cart) {
    if (!cart || !cart.items) {
      return { items: [], total: 0 };
    }

    const formattedItems = cart.items.map(item => this.formatCartItem(item));
    const total = this.calculateTotal(cart.items);

    return {
      items: formattedItems,
      total: total.toFixed(CONFIG.CURRENCY.DECIMAL_PLACES),
      itemCount: formattedItems.length,
      isEmpty: formattedItems.length === 0,
    };
  },

  /**
   * Validate cart
   * @param {array} items - Cart items to validate
   * @returns {object} - Validation result { valid: boolean, errors: [] }
   */
  validateCart(items) {
    const errors = [];

    if (!Array.isArray(items) || items.length === 0) {
      errors.push('Cart is empty');
    }

    items.forEach((item, index) => {
      if (!item.productId && !item.product_id) {
        errors.push(`Item ${index + 1}: Missing product ID`);
      }

      const quantity = item.quantity || 0;
      if (quantity <= 0 || quantity > CONFIG.PRODUCT.MAX_STOCK) {
        errors.push(`Item ${index + 1}: Invalid quantity`);
      }

      const price = item.product?.price || item.price;
      if (!price || price <= 0) {
        errors.push(`Item ${index + 1}: Invalid price`);
      }
    });

    return {
      valid: errors.length === 0,
      errors,
    };
  },

  /**
   * Get cart item count
   * @param {array} items - Cart items
   * @returns {number}
   */
  getItemCount(items) {
    if (!Array.isArray(items)) return 0;
    return items.reduce((count, item) => count + (item.quantity || 0), 0);
  },

  /**
   * Check if item exists in cart
   * @param {array} items - Cart items
   * @param {string} productId - Product ID to check
   * @returns {object|null} - Item if found, null otherwise
   */
  findCartItem(items, productId) {
    if (!Array.isArray(items)) return null;
    return items.find(item => (item.product_id || item.productId) === productId) || null;
  },

  /**
   * Apply discount to cart
   * @param {number} total - Cart total
   * @param {number} discountPercent - Discount percentage
   * @returns {number} - Discounted total
   */
  applyDiscount(total, discountPercent) {
    if (discountPercent < 0 || discountPercent > 100) {
      return total;
    }
    const discountAmount = (total * discountPercent) / 100;
    return parseFloat((total - discountAmount).toFixed(CONFIG.CURRENCY.DECIMAL_PLACES));
  },
};

// Export cart API module
if (typeof module !== 'undefined' && module.exports) {
  module.exports = cartAPI;
}
