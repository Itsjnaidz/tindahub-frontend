/* ============================================================
   TINDAHUB FRONTEND - WALLET API MODULE
   Balance management, transaction history, withdrawals
   ============================================================ */

const walletAPI = {
  /**
   * Get wallet balance
   * @returns {Promise<object>}
   */
  async getBalance() {
    try {
      Logger.debug('Fetching wallet balance');

      const response = await apiClient.get(CONFIG.ENDPOINTS.WALLET_BALANCE);

      Logger.debug('Wallet balance fetched', { balance: response.balance });
      return response;
    } catch (error) {
      Logger.error('Failed to fetch wallet balance', { error: error.message });
      throw error;
    }
  },

  /**
   * Get wallet transaction history
   * @param {object} options - Query parameters
   * @returns {Promise<array>}
   */
  async getTransactions(options = {}) {
    try {
      Logger.debug('Fetching wallet transactions', options);

      const response = await apiClient.get(
        CONFIG.ENDPOINTS.WALLET_TRANSACTIONS,
        { params: options }
      );

      Logger.debug('Transactions fetched', { count: response.length });
      return Array.isArray(response) ? response : [];
    } catch (error) {
      Logger.error('Failed to fetch wallet transactions', { error: error.message });
      return [];
    }
  },

  /**
   * Withdraw funds from wallet
   * @param {object} withdrawalData - Withdrawal information
   * @returns {Promise<object>}
   */
  async withdraw(withdrawalData) {
    try {
      Logger.debug('Processing withdrawal', {
        amount: withdrawalData.amount,
      });

      if (!withdrawalData.amount || withdrawalData.amount <= 0) {
        throw new Error('Valid withdrawal amount is required');
      }

      if (!withdrawalData.bankAccount || withdrawalData.bankAccount.trim().length === 0) {
        throw new Error('Bank account information is required');
      }

      const response = await apiClient.post(
        CONFIG.ENDPOINTS.WALLET_WITHDRAW,
        {
          amount: parseFloat(withdrawalData.amount),
          bankAccount: withdrawalData.bankAccount,
        }
      );

      Logger.info(CONFIG.SUCCESS.WITHDRAWAL_PROCESSED, response);
      return response;
    } catch (error) {
      Logger.error('Failed to process withdrawal', { error: error.message });
      throw error;
    }
  },

  /**
   * Get transaction type display name
   * @param {string} type - Transaction type
   * @returns {string}
   */
  getTransactionTypeName(type) {
    const typeNames = {
      'credit': 'Credit',
      'debit': 'Debit',
      'withdrawal': 'Withdrawal',
      'deposit': 'Deposit',
      'refund': 'Refund',
      'payment': 'Payment',
    };
    return typeNames[type.toLowerCase()] || 'Unknown';
  },

  /**
   * Get transaction type badge color
   * @param {string} type - Transaction type
   * @returns {string}
   */
  getTransactionTypeColor(type) {
    const typeColors = {
      'credit': 'success',
      'debit': 'danger',
      'withdrawal': 'warning',
      'deposit': 'success',
      'refund': 'info',
      'payment': 'danger',
    };
    return typeColors[type.toLowerCase()] || 'default';
  },

  /**
   * Get transaction status display name
   * @param {string} status - Transaction status
   * @returns {string}
   */
  getStatusName(status) {
    const statusNames = {
      'pending': 'Pending',
      'completed': 'Completed',
      'failed': 'Failed',
      'cancelled': 'Cancelled',
    };
    return statusNames[status.toLowerCase()] || 'Unknown';
  },

  /**
   * Get transaction status badge color
   * @param {string} status - Transaction status
   * @returns {string}
   */
  getStatusColor(status) {
    const statusColors = {
      'pending': 'warning',
      'completed': 'success',
      'failed': 'danger',
      'cancelled': 'danger',
    };
    return statusColors[status.toLowerCase()] || 'default';
  },

  /**
   * Format transaction for display
   * @param {object} transaction - Transaction object
   * @returns {object}
   */
  formatTransaction(transaction) {
    return {
      id: transaction.id,
      type: transaction.type,
      typeDisplay: this.getTransactionTypeName(transaction.type),
      typeColor: this.getTransactionTypeColor(transaction.type),
      amount: parseFloat(transaction.amount || 0).toFixed(CONFIG.CURRENCY.DECIMAL_PLACES),
      description: transaction.description,
      status: transaction.status,
      statusDisplay: this.getStatusName(transaction.status),
      statusColor: this.getStatusColor(transaction.status),
      relatedId: transaction.related_id,
      createdAt: transaction.created_at,
      timestamp: new Date(transaction.created_at).getTime(),
    };
  },

  /**
   * Format wallet balance for display
   * @param {object} walletData - Wallet data
   * @returns {object}
   */
  formatBalance(walletData) {
    const balance = parseFloat(walletData.balance || 0);
    return {
      balance: balance.toFixed(CONFIG.CURRENCY.DECIMAL_PLACES),
      displayBalance: `${CONFIG.CURRENCY.SYMBOL}${balance.toFixed(CONFIG.CURRENCY.DECIMAL_PLACES)}`,
      currency: CONFIG.CURRENCY.CODE,
    };
  },

  /**
   * Filter transactions by type
   * @param {array} transactions - Array of transactions
   * @param {string} type - Transaction type to filter
   * @returns {array}
   */
  filterByType(transactions, type) {
    if (!Array.isArray(transactions)) return [];
    return transactions.filter(t => t.type.toLowerCase() === type.toLowerCase());
  },

  /**
   * Filter transactions by status
   * @param {array} transactions - Array of transactions
   * @param {string} status - Status to filter
   * @returns {array}
   */
  filterByStatus(transactions, status) {
    if (!Array.isArray(transactions)) return [];
    return transactions.filter(t => t.status.toLowerCase() === status.toLowerCase());
  },

  /**
   * Filter transactions by date range
   * @param {array} transactions - Array of transactions
   * @param {Date} startDate - Start date
   * @param {Date} endDate - End date
   * @returns {array}
   */
  filterByDateRange(transactions, startDate, endDate) {
    if (!Array.isArray(transactions)) return [];

    const start = startDate.getTime();
    const end = endDate.getTime();

    return transactions.filter(t => {
      const txDate = new Date(t.created_at).getTime();
      return txDate >= start && txDate <= end;
    });
  },

  /**
   * Sort transactions by date
   * @param {array} transactions - Array of transactions
   * @param {string} order - 'asc' or 'desc'
   * @returns {array}
   */
  sortByDate(transactions, order = 'desc') {
    if (!Array.isArray(transactions)) return [];
    return [...transactions].sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();
      return order === 'asc' ? dateA - dateB : dateB - dateA;
    });
  },

  /**
   * Calculate total debits (money out)
   * @param {array} transactions - Array of transactions
   * @returns {number}
   */
  calculateTotalDebits(transactions) {
    if (!Array.isArray(transactions)) return 0;

    return transactions
      .filter(t => ['debit', 'withdrawal', 'payment'].includes(t.type.toLowerCase()))
      .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
  },

  /**
   * Calculate total credits (money in)
   * @param {array} transactions - Array of transactions
   * @returns {number}
   */
  calculateTotalCredits(transactions) {
    if (!Array.isArray(transactions)) return 0;

    return transactions
      .filter(t => ['credit', 'deposit', 'refund'].includes(t.type.toLowerCase()))
      .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
  },

  /**
   * Get wallet statistics
   * @param {number} balance - Current balance
   * @param {array} transactions - Array of transactions
   * @returns {object}
   */
  getStatistics(balance, transactions) {
    const credits = this.calculateTotalCredits(transactions);
    const debits = this.calculateTotalDebits(transactions);

    return {
      balance: parseFloat(balance || 0).toFixed(CONFIG.CURRENCY.DECIMAL_PLACES),
      totalCredits: credits.toFixed(CONFIG.CURRENCY.DECIMAL_PLACES),
      totalDebits: debits.toFixed(CONFIG.CURRENCY.DECIMAL_PLACES),
      transactionCount: Array.isArray(transactions) ? transactions.length : 0,
    };
  },

  /**
   * Validate withdrawal data
   * @param {object} withdrawalData - Withdrawal data to validate
   * @returns {object} - Validation result { valid: boolean, errors: [] }
   */
  validateWithdrawalData(withdrawalData) {
    const errors = [];

    if (!withdrawalData.amount || withdrawalData.amount <= 0) {
      errors.push('Valid withdrawal amount is required');
    }

    if (!withdrawalData.bankAccount || withdrawalData.bankAccount.trim().length === 0) {
      errors.push('Bank account information is required');
    }

    return {
      valid: errors.length === 0,
      errors,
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

  /**
   * Check if user can withdraw
   * @param {number} balance - Current balance
   * @param {number} withdrawAmount - Requested withdrawal amount
   * @param {number} minWithdrawal - Minimum withdrawal amount (default 500)
   * @returns {object} - { canWithdraw: boolean, reason: string }
   */
  validateWithdrawalEligibility(balance, withdrawAmount, minWithdrawal = 500) {
    if (withdrawAmount < minWithdrawal) {
      return {
        canWithdraw: false,
        reason: `Minimum withdrawal amount is ${CONFIG.CURRENCY.SYMBOL}${minWithdrawal}`,
      };
    }

    if (withdrawAmount > balance) {
      return {
        canWithdraw: false,
        reason: 'Insufficient balance',
      };
    }

    return {
      canWithdraw: true,
      reason: 'Eligible for withdrawal',
    };
  },
};

// Export wallet API module
if (typeof module !== 'undefined' && module.exports) {
  module.exports = walletAPI;
}
