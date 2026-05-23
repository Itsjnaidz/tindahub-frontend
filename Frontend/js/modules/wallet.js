/* ============================================================
   TINDAHUB FRONTEND - WALLET MODULE
   Merchant wallet balance, transactions, and withdrawals
   ============================================================ */

const walletModule = {
  state: {
    balance: null,
    transactions: [],
    filterType: 'all',
    filterStatus: 'all',
    searchQuery: '',
    loading: false,
  },

  init() {
    Logger.debug('Initializing wallet module');

    if (!authModule.requireAuth()) return;

    this.setupEventListeners();
    this.loadWallet();
  },

  setupEventListeners() {
    const searchInput = document.getElementById('wallet-search');
    if (searchInput) {
      let searchTimeout;
      searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
          this.state.searchQuery = e.target.value;
          this.renderTransactions();
        }, CONFIG.UI.DEBOUNCE_DELAY);
      });
    }

    const typeFilter = document.getElementById('wallet-filter-type');
    if (typeFilter) {
      typeFilter.addEventListener('change', (e) => {
        this.state.filterType = e.target.value;
        this.renderTransactions();
      });
    }

    const statusFilter = document.getElementById('wallet-filter-status');
    if (statusFilter) {
      statusFilter.addEventListener('change', (e) => {
        this.state.filterStatus = e.target.value;
        this.renderTransactions();
      });
    }

    const withdrawForm = document.getElementById('wallet-withdraw-form');
    if (withdrawForm) {
      withdrawForm.addEventListener('submit', (e) => this.handleWithdrawal(e));
    }
  },

  async loadWallet() {
    try {
      Logger.debug('Loading wallet data');
      this.state.loading = true;

      const balanceData = await walletAPI.getBalance();
      this.state.balance = walletAPI.formatBalance(balanceData);

      const transactions = await walletAPI.getTransactions();
      this.state.transactions = transactions.map(walletAPI.formatTransaction.bind(walletAPI));

      this.renderBalance();
      this.renderTransactions();
    } catch (error) {
      Logger.error('Failed to load wallet', error);
      notificationComponent.error('Failed to load wallet data');
    } finally {
      this.state.loading = false;
    }
  },

  renderBalance() {
    const balanceEl = document.getElementById('wallet-balance');
    const availableEl = document.getElementById('wallet-available');
    const creditsEl = document.getElementById('wallet-credit-total');
    const debitsEl = document.getElementById('wallet-debit-total');

    if (!this.state.balance) return;
    if (balanceEl) balanceEl.textContent = this.state.balance.displayBalance;
    if (availableEl) availableEl.textContent = this.state.balance.currency;
    if (creditsEl) creditsEl.textContent = `${CONFIG.CURRENCY.SYMBOL}${walletAPI.calculateTotalCredits(this.state.transactions).toFixed(CONFIG.CURRENCY.DECIMAL_PLACES)}`;
    if (debitsEl) debitsEl.textContent = `${CONFIG.CURRENCY.SYMBOL}${walletAPI.calculateTotalDebits(this.state.transactions).toFixed(CONFIG.CURRENCY.DECIMAL_PLACES)}`;
  },

  renderTransactions() {
    const list = document.getElementById('wallet-transactions-list');
    const count = document.getElementById('wallet-transactions-count');

    if (!list) return;

    const filtered = this.getFilteredTransactions();

    list.innerHTML = '';
    if (count) count.textContent = filtered.length;

    if (!filtered || filtered.length === 0) {
      list.innerHTML = `
        <div class="card py-xl text-center">
          <h3>No transactions yet</h3>
          <p class="text-light">Once you receive funds or process withdrawals, your transaction history will appear here.</p>
        </div>
      `;
      return;
    }

    filtered.forEach(transaction => {
      list.appendChild(this.createTransactionItem(transaction));
    });
  },

  getFilteredTransactions() {
    let result = [...this.state.transactions];

    if (this.state.filterType !== 'all') {
      result = result.filter(transaction => transaction.type.toLowerCase() === this.state.filterType.toLowerCase());
    }

    if (this.state.filterStatus !== 'all') {
      result = result.filter(transaction => transaction.status.toLowerCase() === this.state.filterStatus.toLowerCase());
    }

    if (this.state.searchQuery && this.state.searchQuery.trim().length > 0) {
      const search = this.state.searchQuery.toLowerCase();
      result = result.filter(transaction =>
        transaction.description.toLowerCase().includes(search) ||
        transaction.typeDisplay.toLowerCase().includes(search) ||
        transaction.statusDisplay.toLowerCase().includes(search)
      );
    }

    return result;
  },

  createTransactionItem(transaction) {
    const item = document.createElement('div');
    item.className = 'card mb-md';
    item.innerHTML = `
      <div class="card-body row gap-sm align-center">
        <div class="col-3">
          <p class="text-light text-sm mb-1">Type</p>
          <span class="badge badge-${transaction.typeColor}">${this.sanitizeHTML(transaction.typeDisplay)}</span>
        </div>
        <div class="col-3">
          <p class="text-light text-sm mb-1">Amount</p>
          <p class="text-semi-bold mb-0">${CONFIG.CURRENCY.SYMBOL}${transaction.amount}</p>
        </div>
        <div class="col-3">
          <p class="text-light text-sm mb-1">Status</p>
          <span class="badge badge-${transaction.statusColor}">${this.sanitizeHTML(transaction.statusDisplay)}</span>
        </div>
        <div class="col-3 text-right">
          <p class="text-light text-sm mb-1">Date</p>
          <p class="mb-0">${TindaHubApp.formatDate(transaction.createdAt)}</p>
        </div>
      </div>
    `;
    return item;
  },

  async handleWithdrawal(event) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const amount = parseFloat(formData.get('withdraw-amount'));
    const bankAccount = formData.get('withdraw-bank-account');

    if (!amount || amount <= 0) {
      notificationComponent.error('Enter a valid withdrawal amount');
      return;
    }

    if (!bankAccount || bankAccount.trim().length === 0) {
      notificationComponent.error('Bank account details are required');
      return;
    }

    try {
      const submitBtn = event.target.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner sm"></span> Submitting...';

      await walletAPI.withdraw({ amount, bankAccount });
      notificationComponent.success(CONFIG.SUCCESS.WITHDRAWAL_PROCESSED);
      event.target.reset();
      await this.loadWallet();
    } catch (error) {
      Logger.error('Withdrawal request failed', error);
      notificationComponent.error(error.message || 'Failed to process withdrawal');
    } finally {
      const submitBtn = event.target.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Request Withdrawal';
      }
    }
  },

  sanitizeHTML(html) {
    const div = document.createElement('div');
    div.textContent = html;
    return div.innerHTML;
  },
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => walletModule.init());
} else {
  walletModule.init();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = walletModule;
}
