/* ============================================================
   TINDAHUB FRONTEND - ORDER API MODULE
   Create orders, track status, manage order lifecycle
   ============================================================ */

const orderAPI = {
  /**
   * Create a new order
   * @param {object} orderData - Order information
   * @returns {Promise<object>}
   */
  async createOrder(orderData) {
    try {
      Logger.debug('Creating order', orderData);

      if (!orderData.items || !Array.isArray(orderData.items) || orderData.items.length === 0) {
        throw new Error('Order must contain at least one item');
      }

      if (!orderData.shippingAddress || orderData.shippingAddress.trim().length === 0) {
        throw new Error('Shipping address is required');
      }

      if (!orderData.totalAmount || orderData.totalAmount <= 0) {
        throw new Error('Total amount must be greater than 0');
      }

      const response = await apiClient.post(
        CONFIG.ENDPOINTS.ORDER_CREATE,
        {
          items: orderData.items,
          shippingAddress: orderData.shippingAddress,
          totalAmount: parseFloat(orderData.totalAmount),
          merchantId: orderData.merchantId,
        }
      );

      Logger.info(CONFIG.SUCCESS.ORDER_CREATED, response);
      return response;
    } catch (error) {
      Logger.error('Failed to create order', { error: error.message });
      throw error;
    }
  },

  /**
   * Get all user orders
   * @param {object} options - Query parameters
   * @returns {Promise<array>}
   */
  async getUserOrders(options = {}) {
    try {
      Logger.debug('Fetching user orders', options);

      const response = await apiClient.get(
        CONFIG.ENDPOINTS.ORDER_GET_ALL,
        { params: options }
      );

      Logger.debug('Orders fetched successfully', { count: response.length });
      return Array.isArray(response) ? response : [];
    } catch (error) {
      Logger.error('Failed to fetch orders', { error: error.message });
      return [];
    }
  },

  /**
   * Get order by ID
   * @param {string} orderId - Order ID
   * @returns {Promise<object>}
   */
  async getOrderById(orderId) {
    try {
      Logger.debug('Fetching order', { orderId });

      if (!orderId) {
        throw new Error('Order ID is required');
      }

      const endpoint = apiClient.interpolateURL(CONFIG.ENDPOINTS.ORDER_GET_BY_ID, { orderId });
      const response = await apiClient.get(endpoint);

      Logger.debug('Order fetched successfully', response);
      return response;
    } catch (error) {
      Logger.error('Failed to fetch order', { error: error.message });
      throw error;
    }
  },

  /**
   * Update order status
   * @param {string} orderId - Order ID
   * @param {string} status - New status
   * @returns {Promise<object>}
   */
  async updateOrderStatus(orderId, status) {
    try {
      Logger.debug('Updating order status', { orderId, status });

      if (!orderId) {
        throw new Error('Order ID is required');
      }

      const validStatuses = Object.values(CONFIG.ORDER_STATUS);
      if (!validStatuses.includes(status)) {
        throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
      }

      const endpoint = apiClient.interpolateURL(CONFIG.ENDPOINTS.ORDER_UPDATE_STATUS, { orderId });
      const response = await apiClient.put(endpoint, { status });

      Logger.info('Order status updated successfully', response);
      return response;
    } catch (error) {
      Logger.error('Failed to update order status', { error: error.message });
      throw error;
    }
  },

  /**
   * Cancel order
   * @param {string} orderId - Order ID
   * @param {string} reason - Cancellation reason
   * @returns {Promise<object>}
   */
  async cancelOrder(orderId, reason = '') {
    try {
      Logger.debug('Cancelling order', { orderId, reason });

      if (!orderId) {
        throw new Error('Order ID is required');
      }

      const endpoint = apiClient.interpolateURL(CONFIG.ENDPOINTS.ORDER_CANCEL, { orderId });
      const response = await apiClient.put(endpoint, { reason });

      Logger.info(CONFIG.SUCCESS.ORDER_CANCELLED, response);
      return response;
    } catch (error) {
      Logger.error('Failed to cancel order', { error: error.message });
      throw error;
    }
  },

  /**
   * Get order status display name
   * @param {string} status - Order status code
   * @returns {string}
   */
  getStatusDisplayName(status) {
    const statusNames = {
      [CONFIG.ORDER_STATUS.PENDING]: 'Pending',
      [CONFIG.ORDER_STATUS.PROCESSING]: 'Processing',
      [CONFIG.ORDER_STATUS.SHIPPED]: 'Shipped',
      [CONFIG.ORDER_STATUS.DELIVERED]: 'Delivered',
      [CONFIG.ORDER_STATUS.CANCELLED]: 'Cancelled',
    };
    return statusNames[status] || 'Unknown';
  },

  /**
   * Get order status badge color
   * @param {string} status - Order status code
   * @returns {string}
   */
  getStatusBadgeColor(status) {
    const statusColors = {
      [CONFIG.ORDER_STATUS.PENDING]: 'warning',
      [CONFIG.ORDER_STATUS.PROCESSING]: 'info',
      [CONFIG.ORDER_STATUS.SHIPPED]: 'info',
      [CONFIG.ORDER_STATUS.DELIVERED]: 'success',
      [CONFIG.ORDER_STATUS.CANCELLED]: 'danger',
    };
    return statusColors[status] || 'default';
  },

  /**
   * Can order be cancelled
   * @param {string} status - Order status
   * @returns {boolean}
   */
  canBeCancelled(status) {
    const cancellableStatuses = [
      CONFIG.ORDER_STATUS.PENDING,
      CONFIG.ORDER_STATUS.PROCESSING,
    ];
    return cancellableStatuses.includes(status);
  },

  /**
   * Format order for display
   * @param {object} order - Order object
   * @returns {object}
   */
  formatOrder(order) {
    return {
      id: order.id,
      customerId: order.customer_id,
      merchantId: order.merchant_id,
      items: order.items || [],
      shippingAddress: order.shipping_address,
      totalAmount: parseFloat(order.total_amount || 0).toFixed(CONFIG.CURRENCY.DECIMAL_PLACES),
      status: order.status,
      statusDisplay: this.getStatusDisplayName(order.status),
      statusColor: this.getStatusBadgeColor(order.status),
      createdAt: order.created_at,
      updatedAt: order.updated_at,
      canCancel: this.canBeCancelled(order.status),
    };
  },

  /**
   * Filter orders by status
   * @param {array} orders - Array of orders
   * @param {string} status - Status to filter by
   * @returns {array}
   */
  filterByStatus(orders, status) {
    if (!Array.isArray(orders)) return [];
    return orders.filter(order => order.status === status);
  },

  /**
   * Sort orders by date
   * @param {array} orders - Array of orders
   * @param {string} order - 'asc' or 'desc'
   * @returns {array}
   */
  sortByDate(orders, order = 'desc') {
    if (!Array.isArray(orders)) return [];
    return [...orders].sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();
      return order === 'asc' ? dateA - dateB : dateB - dateA;
    });
  },

  /**
   * Get order statistics
   * @param {array} orders - Array of orders
   * @returns {object}
   */
  getStatistics(orders) {
    if (!Array.isArray(orders) || orders.length === 0) {
      return {
        total: 0,
        pending: 0,
        processing: 0,
        shipped: 0,
        delivered: 0,
        cancelled: 0,
        totalValue: 0,
      };
    }

    const stats = {
      total: orders.length,
      pending: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
      totalValue: 0,
    };

    orders.forEach(order => {
      stats[order.status] = (stats[order.status] || 0) + 1;
      stats.totalValue += parseFloat(order.total_amount || 0);
    });

    stats.totalValue = parseFloat(stats.totalValue.toFixed(CONFIG.CURRENCY.DECIMAL_PLACES));
    return stats;
  },

  /**
   * Validate order data
   * @param {object} orderData - Order data to validate
   * @returns {object} - Validation result { valid: boolean, errors: [] }
   */
  validateOrderData(orderData) {
    const errors = [];

    if (!orderData.items || !Array.isArray(orderData.items) || orderData.items.length === 0) {
      errors.push('Order must contain at least one item');
    } else {
      orderData.items.forEach((item, index) => {
        if (!item.productId) {
          errors.push(`Item ${index + 1}: Missing product ID`);
        }
        if (!item.quantity || item.quantity <= 0) {
          errors.push(`Item ${index + 1}: Invalid quantity`);
        }
      });
    }

    if (!orderData.shippingAddress || orderData.shippingAddress.trim().length === 0) {
      errors.push('Shipping address is required');
    }

    if (!orderData.totalAmount || orderData.totalAmount <= 0) {
      errors.push('Total amount must be greater than 0');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  },
};

// Export order API module
if (typeof module !== 'undefined' && module.exports) {
  module.exports = orderAPI;
}
