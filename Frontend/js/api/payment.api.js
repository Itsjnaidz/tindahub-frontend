/* ============================================================
   TINDAHUB FRONTEND - PAYMENT API MODULE
   GCash, Maya payment processing, transaction history
   ============================================================ */

const paymentAPI = {
  /**
   * Process GCash payment
   * @param {object} paymentData - Payment information
   * @returns {Promise<object>}
   */
  async processGCashPayment(paymentData) {
    try {
      Logger.debug('Processing GCash payment', {
        orderId: paymentData.orderId,
        amount: paymentData.amount,
      });

      if (!paymentData.orderId) {
        throw new Error('Order ID is required');
      }

      if (!paymentData.amount || paymentData.amount <= 0) {
        throw new Error('Valid amount is required');
      }

      if (!paymentData.gcashNumber) {
        throw new Error('GCash number is required');
      }

      const response = await apiClient.post(
        CONFIG.ENDPOINTS.PAYMENT_GCASH,
        {
          orderId: paymentData.orderId,
          amount: parseFloat(paymentData.amount),
          gcashNumber: paymentData.gcashNumber,
        }
      );

      Logger.info(CONFIG.SUCCESS.PAYMENT_COMPLETED, response);
      return response;
    } catch (error) {
      Logger.error('Failed to process GCash payment', { error: error.message });
      throw error;
    }
  },

  /**
   * Process Maya payment
   * @param {object} paymentData - Payment information
   * @returns {Promise<object>}
   */
  async processMayaPayment(paymentData) {
    try {
      Logger.debug('Processing Maya payment', {
        orderId: paymentData.orderId,
        amount: paymentData.amount,
      });

      if (!paymentData.orderId) {
        throw new Error('Order ID is required');
      }

      if (!paymentData.amount || paymentData.amount <= 0) {
        throw new Error('Valid amount is required');
      }

      if (!paymentData.cardToken) {
        throw new Error('Card token is required');
      }

      const response = await apiClient.post(
        CONFIG.ENDPOINTS.PAYMENT_MAYA,
        {
          orderId: paymentData.orderId,
          amount: parseFloat(paymentData.amount),
          cardToken: paymentData.cardToken,
        }
      );

      Logger.info(CONFIG.SUCCESS.PAYMENT_COMPLETED, response);
      return response;
    } catch (error) {
      Logger.error('Failed to process Maya payment', { error: error.message });
      throw error;
    }
  },

  /**
   * Get transaction history for order
   * @param {string} orderId - Order ID
   * @returns {Promise<array>}
   */
  async getTransactionHistory(orderId) {
    try {
      Logger.debug('Fetching transaction history', { orderId });

      if (!orderId) {
        throw new Error('Order ID is required');
      }

      const endpoint = apiClient.interpolateURL(CONFIG.ENDPOINTS.PAYMENT_TRANSACTIONS, { orderId });
      const response = await apiClient.get(endpoint);

      Logger.debug('Transaction history fetched', { count: response.length });
      return Array.isArray(response) ? response : [];
    } catch (error) {
      Logger.error('Failed to fetch transaction history', { error: error.message });
      return [];
    }
  },

  /**
   * Get payment method display name
   * @param {string} method - Payment method code
   * @returns {string}
   */
  getPaymentMethodName(method) {
    const methodNames = {
      [CONFIG.PAYMENT_METHODS.GCASH]: 'GCash',
      [CONFIG.PAYMENT_METHODS.MAYA]: 'Maya',
    };
    return methodNames[method] || 'Unknown';
  },

  /**
   * Validate GCash number format
   * @param {string} gcashNumber - GCash number
   * @returns {boolean}
   */
  validateGCashNumber(gcashNumber) {
    // GCash is typically +63 followed by valid Philippine number
    const gcashRegex = /^(\+63|0)9\d{9}$/;
    return gcashRegex.test(gcashNumber.replace(/\s+/g, ''));
  },

  /**
   * Validate card token format
   * @param {string} cardToken - Card token
   * @returns {boolean}
   */
  validateCardToken(cardToken) {
    // Basic validation - token should be non-empty and reasonable length
    return cardToken && cardToken.trim().length >= 10;
  },

  /**
   * Format transaction for display
   * @param {object} transaction - Transaction object
   * @returns {object}
   */
  formatTransaction(transaction) {
    return {
      id: transaction.id,
      orderId: transaction.order_id,
      amount: parseFloat(transaction.amount || 0).toFixed(CONFIG.CURRENCY.DECIMAL_PLACES),
      method: transaction.payment_method,
      methodDisplay: this.getPaymentMethodName(transaction.payment_method),
      status: transaction.status,
      createdAt: transaction.created_at,
    };
  },

  /**
   * Mock payment processing for demo
   * @param {object} paymentData - Payment information
   * @returns {Promise<object>}
   */
  async processMockPayment(paymentData) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          message: 'Payment processed successfully',
          transaction: {
            id: 'TXN-' + Date.now(),
            orderId: paymentData.orderId,
            amount: paymentData.amount,
            method: paymentData.method,
            status: 'completed',
            timestamp: new Date().toISOString(),
          },
        });
      }, 2000);
    });
  },

  /**
   * Validate payment data
   * @param {object} paymentData - Payment data to validate
   * @returns {object} - Validation result { valid: boolean, errors: [] }
   */
  validatePaymentData(paymentData) {
    const errors = [];

    if (!paymentData.orderId || paymentData.orderId.trim().length === 0) {
      errors.push('Order ID is required');
    }

    if (!paymentData.amount || paymentData.amount <= 0) {
      errors.push('Valid amount is required');
    }

    if (!paymentData.method || !Object.values(CONFIG.PAYMENT_METHODS).includes(paymentData.method)) {
      errors.push('Valid payment method is required');
    }

    if (paymentData.method === CONFIG.PAYMENT_METHODS.GCASH) {
      if (!paymentData.gcashNumber || !this.validateGCashNumber(paymentData.gcashNumber)) {
        errors.push('Valid GCash number is required');
      }
    }

    if (paymentData.method === CONFIG.PAYMENT_METHODS.MAYA) {
      if (!paymentData.cardToken || !this.validateCardToken(paymentData.cardToken)) {
        errors.push('Valid card token is required');
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  },

  /**
   * Calculate payment with fees
   * @param {number} amount - Base amount
   * @param {number} feePercent - Fee percentage
   * @returns {object} - { baseAmount, fee, totalAmount }
   */
  calculateWithFees(amount, feePercent = 2.5) {
    const baseAmount = parseFloat(amount);
    const fee = parseFloat((baseAmount * feePercent / 100).toFixed(2));
    const totalAmount = parseFloat((baseAmount + fee).toFixed(2));

    return {
      baseAmount: baseAmount.toFixed(CONFIG.CURRENCY.DECIMAL_PLACES),
      fee: fee.toFixed(CONFIG.CURRENCY.DECIMAL_PLACES),
      totalAmount: totalAmount.toFixed(CONFIG.CURRENCY.DECIMAL_PLACES),
    };
  },

  /**
   * Format currency
   * @param {number} amount - Amount to format
   * @returns {string}
   */
  formatCurrency(amount) {
    return `${CONFIG.CURRENCY.SYMBOL}${parseFloat(amount).toFixed(CONFIG.CURRENCY.DECIMAL_PLACES)}`;
  },
};

// Export payment API module
if (typeof module !== 'undefined' && module.exports) {
  module.exports = paymentAPI;
}
