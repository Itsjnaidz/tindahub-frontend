/* ============================================================
   TINDAHUB FRONTEND - PRODUCT API MODULE
   CRUD operations for products, inventory management
   ============================================================ */

const productAPI = {
  /**
   * Create a new product
   * @param {object} productData - Product information
   * @returns {Promise<object>} - Created product
   */
  async createProduct(productData) {
    try {
      Logger.debug('Creating product', productData);

      if (!productData.name || !productData.price) {
        throw new Error('Product name and price are required');
      }

      if (productData.price < CONFIG.PRODUCT.MIN_PRICE || productData.price > CONFIG.PRODUCT.MAX_PRICE) {
        throw new Error(`Price must be between ${CONFIG.PRODUCT.MIN_PRICE} and ${CONFIG.PRODUCT.MAX_PRICE}`);
      }

      const response = await apiClient.post(
        CONFIG.ENDPOINTS.PRODUCT_CREATE,
        {
          name: productData.name,
          description: productData.description || null,
          price: parseFloat(productData.price),
          categoryId: productData.categoryId || null,
          stock: parseInt(productData.stock || productData.inventory || 0),
          inventory: parseInt(productData.stock || productData.inventory || 0),
          image: productData.image || null,
        }
      );

      Logger.info(CONFIG.SUCCESS.PRODUCT_ADDED, response);
      return response;
    } catch (error) {
      Logger.error('Failed to create product', { error: error.message });
      throw error;
    }
  },

  /**
   * Get all products for merchant
   * @param {object} options - Query parameters
   * @returns {Promise<array>} - Array of products
   */
  async getAllProducts(options = {}) {
    try {
      Logger.debug('Fetching all products', options);

      const response = await apiClient.get(
        CONFIG.ENDPOINTS.PRODUCT_GET_ALL,
        { params: options }
      );

      Logger.debug('Products fetched successfully', { count: response.length });
      return Array.isArray(response) ? response : [];
    } catch (error) {
      Logger.error('Failed to fetch products', { error: error.message });
      return [];
    }
  },

  /**
   * Get product by ID
   * @param {string} productId - Product ID
   * @returns {Promise<object>} - Product details
   */
  async getProductById(productId) {
    try {
      Logger.debug('Fetching product', { productId });

      if (!productId) {
        throw new Error('Product ID is required');
      }

      const endpoint = apiClient.interpolateURL(CONFIG.ENDPOINTS.PRODUCT_GET_BY_ID, { productId });
      const response = await apiClient.get(endpoint);

      Logger.debug('Product fetched successfully', response);
      return response;
    } catch (error) {
      Logger.error('Failed to fetch product', { error: error.message });
      throw error;
    }
  },

  /**
   * Update product
   * @param {string} productId - Product ID
   * @param {object} updateData - Product update data
   * @returns {Promise<object>} - Updated product
   */
  async updateProduct(productId, updateData) {
    try {
      Logger.debug('Updating product', { productId, updateData });

      if (!productId) {
        throw new Error('Product ID is required');
      }

      // Validate price if provided
      if (updateData.price !== undefined) {
        if (updateData.price < CONFIG.PRODUCT.MIN_PRICE || updateData.price > CONFIG.PRODUCT.MAX_PRICE) {
          throw new Error(`Price must be between ${CONFIG.PRODUCT.MIN_PRICE} and ${CONFIG.PRODUCT.MAX_PRICE}`);
        }
        updateData.price = parseFloat(updateData.price);
      }

      // Validate stock if provided
      if (updateData.stock !== undefined || updateData.inventory !== undefined) {
        const stock = updateData.stock || updateData.inventory;
        if (stock < CONFIG.PRODUCT.MIN_STOCK || stock > CONFIG.PRODUCT.MAX_STOCK) {
          throw new Error(`Stock must be between ${CONFIG.PRODUCT.MIN_STOCK} and ${CONFIG.PRODUCT.MAX_STOCK}`);
        }
        if (updateData.inventory !== undefined) {
          updateData.inventory = parseInt(stock);
        }
        if (updateData.stock !== undefined) {
          updateData.stock = parseInt(stock);
        }
      }

      const endpoint = apiClient.interpolateURL(CONFIG.ENDPOINTS.PRODUCT_UPDATE, { productId });
      const response = await apiClient.put(endpoint, updateData);

      Logger.info(CONFIG.SUCCESS.PRODUCT_UPDATED, response);
      return response;
    } catch (error) {
      Logger.error('Failed to update product', { error: error.message });
      throw error;
    }
  },

  /**
   * Delete product
   * @param {string} productId - Product ID
   * @returns {Promise<object>} - Delete response
   */
  async deleteProduct(productId) {
    try {
      Logger.debug('Deleting product', { productId });

      if (!productId) {
        throw new Error('Product ID is required');
      }

      const endpoint = apiClient.interpolateURL(CONFIG.ENDPOINTS.PRODUCT_DELETE, { productId });
      const response = await apiClient.delete(endpoint);

      Logger.info(CONFIG.SUCCESS.PRODUCT_DELETED, response);
      return response;
    } catch (error) {
      Logger.error('Failed to delete product', { error: error.message });
      throw error;
    }
  },

  /**
   * Update product inventory/stock
   * @param {string} productId - Product ID
   * @param {number} quantity - New stock quantity
   * @returns {Promise<object>} - Updated product
   */
  async updateInventory(productId, quantity) {
    try {
      Logger.debug('Updating inventory', { productId, quantity });

      if (!productId) {
        throw new Error('Product ID is required');
      }

      if (typeof quantity !== 'number' || quantity < CONFIG.PRODUCT.MIN_STOCK) {
        throw new Error('Invalid quantity');
      }

      const endpoint = apiClient.interpolateURL(CONFIG.ENDPOINTS.PRODUCT_UPDATE_INVENTORY, { productId });
      const response = await apiClient.put(endpoint, { quantity });

      Logger.info('Inventory updated successfully', response);
      return response;
    } catch (error) {
      Logger.error('Failed to update inventory', { error: error.message });
      throw error;
    }
  },

  /**
   * Check product availability
   * @param {string} productId - Product ID
   * @param {number} requestedQuantity - Quantity to check
   * @returns {Promise<boolean>}
   */
  async isProductAvailable(productId, requestedQuantity) {
    try {
      const product = await this.getProductById(productId);
      const availableStock = product.stock || 0;
      return availableStock >= requestedQuantity;
    } catch (error) {
      Logger.error('Failed to check product availability', { error: error.message });
      return false;
    }
  },

  /**
   * Format product data for display
   * @param {object} product - Product object
   * @returns {object}
   */
  formatProductData(product) {
    return {
      id: product.id,
      name: product.name,
      description: product.description,
      price: parseFloat(product.price).toFixed(CONFIG.CURRENCY.DECIMAL_PLACES),
      stock: parseInt(product.stock || 0),
      image: product.image,
      categoryId: product.categoryId,
      createdAt: product.created_at,
      updatedAt: product.updated_at,
      merchantId: product.merchant_id,
    };
  },

  /**
   * Validate product data
   * @param {object} productData - Product data to validate
   * @returns {object} - Validation result { valid: boolean, errors: [] }
   */
  validateProductData(productData) {
    const errors = [];

    if (!productData.name || productData.name.trim().length === 0) {
      errors.push('Product name is required');
    }

    if (!productData.price || isNaN(productData.price)) {
      errors.push('Valid product price is required');
    } else if (productData.price < CONFIG.PRODUCT.MIN_PRICE || productData.price > CONFIG.PRODUCT.MAX_PRICE) {
      errors.push(`Price must be between ${CONFIG.PRODUCT.MIN_PRICE} and ${CONFIG.PRODUCT.MAX_PRICE}`);
    }

    if (productData.stock !== undefined && productData.stock !== null) {
      const stock = parseInt(productData.stock);
      if (isNaN(stock) || stock < CONFIG.PRODUCT.MIN_STOCK || stock > CONFIG.PRODUCT.MAX_STOCK) {
        errors.push(`Stock must be between ${CONFIG.PRODUCT.MIN_STOCK} and ${CONFIG.PRODUCT.MAX_STOCK}`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  },
};

// Export product API module
if (typeof module !== 'undefined' && module.exports) {
  module.exports = productAPI;
}
