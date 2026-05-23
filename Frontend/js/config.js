/* ============================================================
   TINDAHUB FRONTEND - GLOBAL CONFIGURATION
   Environment constants, API endpoints, utility settings
   ============================================================ */

const CONFIG = {
  // API Configuration
  API: {
    BASE_URL: 'https://tindahub-api.onrender.com/api/v1',
    TIMEOUT: 30000, // 30 seconds
    RETRY_ATTEMPTS: 3,
    RETRY_DELAY: 1000, // 1 second
  },

  // Local Storage Keys
  STORAGE: {
    TOKEN: 'tindahub_auth_token',
    USER: 'tindahub_user',
    CART: 'tindahub_cart',
    PREFERENCES: 'tindahub_preferences',
  },

  // Session Configuration
  SESSION: {
    TOKEN_EXPIRY: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
    AUTO_LOGOUT_TIMER: 30 * 60 * 1000, // 30 minutes in milliseconds
  },

  // UI Configuration
  UI: {
    TOAST_DURATION: 4000, // 4 seconds
    MODAL_ANIMATION_DURATION: 300, // 300ms
    DEBOUNCE_DELAY: 300, // 300ms
    MOBILE_FRAME_WIDTH: 375,
    MOBILE_FRAME_HEIGHT: 812,
  },

  // Pagination
  PAGINATION: {
    DEFAULT_PAGE_SIZE: 20,
    MAX_PAGE_SIZE: 100,
  },

  // Product Configuration
  PRODUCT: {
    MIN_PRICE: 0,
    MAX_PRICE: 999999,
    MIN_STOCK: 0,
    MAX_STOCK: 99999,
  },

  // Payment Methods
  PAYMENT_METHODS: {
    GCASH: 'gcash',
    MAYA: 'maya',
  },

  // Order Status Workflow
  ORDER_STATUS: {
    PENDING: 'pending',
    PROCESSING: 'processing',
    SHIPPED: 'shipped',
    DELIVERED: 'delivered',
    CANCELLED: 'cancelled',
  },

  // Currency
  CURRENCY: {
    SYMBOL: '₱',
    CODE: 'PHP',
    DECIMAL_PLACES: 2,
  },

  // Feature Flags
  FEATURES: {
    ENABLE_ANALYTICS: true,
    ENABLE_NOTIFICATIONS: true,
    ENABLE_WALLET: true,
    ENABLE_WISHLIST: false,
    ENABLE_REVIEWS: false,
  },

  // Regular Expressions for Validation
  REGEX: {
    PHONE: /^09\d{9}$/, // Philippine phone format
    EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    OTP: /^\d{6}$/,
    PRICE: /^\d+(\.\d{1,2})?$/,
    URL: /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/,
  },

  // Error Messages
  ERRORS: {
    NETWORK_ERROR: 'Network error. Please check your connection.',
    SERVER_ERROR: 'Server error. Please try again later.',
    UNAUTHORIZED: 'Unauthorized. Please log in again.',
    FORBIDDEN: 'You do not have permission to perform this action.',
    NOT_FOUND: 'Resource not found.',
    VALIDATION_ERROR: 'Please check your input and try again.',
    TIMEOUT_ERROR: 'Request timeout. Please try again.',
    UNKNOWN_ERROR: 'An unexpected error occurred.',
  },

  // Success Messages
  SUCCESS: {
    LOGIN: 'Login successful!',
    LOGOUT: 'Logged out successfully.',
    PRODUCT_ADDED: 'Product added successfully.',
    PRODUCT_UPDATED: 'Product updated successfully.',
    PRODUCT_DELETED: 'Product deleted successfully.',
    ITEM_ADDED_TO_CART: 'Item added to cart.',
    ITEM_REMOVED_FROM_CART: 'Item removed from cart.',
    CART_CLEARED: 'Cart cleared.',
    ORDER_CREATED: 'Order created successfully.',
    ORDER_CANCELLED: 'Order cancelled successfully.',
    PAYMENT_COMPLETED: 'Payment completed successfully.',
    WITHDRAWAL_PROCESSED: 'Withdrawal processed successfully.',
    STORE_REGISTERED: 'Store registered successfully.',
  },

  // Color Palette
  COLORS: {
    PRIMARY_ACCENT: '#FF6A00',
    PRIMARY_DARK: '#C73E00',
    BACKGROUND_NEUTRAL: '#FFF2EC',
    SURFACE_GRAY: '#F5F5F5',
    TEXT_DARK: '#333333',
    TEXT_LIGHT: '#666666',
    TEXT_LIGHTER: '#999999',
    SUCCESS: '#2ECC71',
    DANGER: '#E74C3C',
    WARNING: '#F39C12',
    INFO: '#3498DB',
    BORDER: '#EEEEEE',
  },

  // Routes (Frontend URL paths)
  ROUTES: {
    HOME: '/',
    LOGIN: '/login.html',
    STORE: '/store.html',
    PRODUCTS: '/products.html',
    CART: '/cart.html',
    ORDERS: '/orders.html',
    WALLET: '/wallet.html',
    CHECKOUT: '/checkout',
  },

  // API Endpoint Paths
  ENDPOINTS: {
    // Auth
    AUTH_GENERATE_OTP: '/auth/generate-otp',
    AUTH_VERIFY_OTP: '/auth/verify-otp',
    AUTH_LOGOUT: '/auth/logout',

    // Analytics
    ANALYTICS_MERCHANT: '/analytics/merchant',
    ANALYTICS_ORDERS: '/analytics/orders',

    // Cart
    CART_ADD: '/cart/add',
    CART_GET: '/cart',
    CART_UPDATE: '/cart/:cartItemId',
    CART_DELETE_ITEM: '/cart/:cartItemId',
    CART_DELETE_ALL: '/cart',

    // Category
    CATEGORY_CREATE: '/category',
    CATEGORY_GET_ALL: '/category',
    CATEGORY_UPDATE: '/category/:categoryId',
    CATEGORY_DELETE: '/category/:categoryId',

    // Delivery
    DELIVERY_TRACKING: '/delivery/tracking',
    DELIVERY_TRACKING_GET: '/delivery/tracking/:orderId',
    DELIVERY_STATUS_UPDATE: '/delivery/:orderId/status',

    // Notification
    NOTIFICATION_SMS: '/notification/sms',
    NOTIFICATION_HISTORY: '/notification/history',

    // Order
    ORDER_CREATE: '/order',
    ORDER_GET_ALL: '/order',
    ORDER_GET_BY_ID: '/order/:orderId',
    ORDER_UPDATE_STATUS: '/order/:orderId/status',
    ORDER_CANCEL: '/order/:orderId/cancel',

    // Payment
    PAYMENT_GCASH: '/payment/gcash',
    PAYMENT_MAYA: '/payment/maya',
    PAYMENT_TRANSACTIONS: '/payment/transactions/:orderId',

    // Product
    PRODUCT_CREATE: '/product',
    PRODUCT_GET_ALL: '/product',
    PRODUCT_GET_BY_ID: '/product/:productId',
    PRODUCT_UPDATE: '/product/:productId',
    PRODUCT_DELETE: '/product/:productId',
    PRODUCT_UPDATE_INVENTORY: '/product/:productId/inventory',

    // Store
    STORE_REGISTER: '/store/register',
    STORE_GET: '/store/:storeId',
    STORE_UPDATE: '/store/:storeId',

    // Wallet
    WALLET_BALANCE: '/wallet/balance',
    WALLET_TRANSACTIONS: '/wallet/transactions',
    WALLET_WITHDRAW: '/wallet/withdraw',
  },

  // Log Levels
  LOG_LEVELS: {
    DEBUG: 'DEBUG',
    INFO: 'INFO',
    WARN: 'WARN',
    ERROR: 'ERROR',
  },

  // Environment
  ENVIRONMENT: process.env.NODE_ENV || 'development',
  DEBUG: process.env.NODE_ENV !== 'production',
};

// Freeze configuration to prevent accidental modifications
Object.freeze(CONFIG);
Object.freeze(CONFIG.API);
Object.freeze(CONFIG.STORAGE);
Object.freeze(CONFIG.SESSION);
Object.freeze(CONFIG.UI);
Object.freeze(CONFIG.PAGINATION);
Object.freeze(CONFIG.PRODUCT);
Object.freeze(CONFIG.PAYMENT_METHODS);
Object.freeze(CONFIG.ORDER_STATUS);
Object.freeze(CONFIG.CURRENCY);
Object.freeze(CONFIG.FEATURES);
Object.freeze(CONFIG.REGEX);
Object.freeze(CONFIG.ERRORS);
Object.freeze(CONFIG.SUCCESS);
Object.freeze(CONFIG.COLORS);
Object.freeze(CONFIG.ROUTES);
Object.freeze(CONFIG.ENDPOINTS);
Object.freeze(CONFIG.LOG_LEVELS);

// Logger utility
const Logger = {
  log: (level, message, data = null) => {
    if (CONFIG.DEBUG || level === 'ERROR') {
      const timestamp = new Date().toISOString();
      const logMessage = `[${timestamp}] [${level}] ${message}`;
      
      if (data) {
        console.log(logMessage, data);
      } else {
        console.log(logMessage);
      }
    }
  },

  debug: (message, data) => Logger.log(CONFIG.LOG_LEVELS.DEBUG, message, data),
  info: (message, data) => Logger.log(CONFIG.LOG_LEVELS.INFO, message, data),
  warn: (message, data) => Logger.log(CONFIG.LOG_LEVELS.WARN, message, data),
  error: (message, data) => Logger.log(CONFIG.LOG_LEVELS.ERROR, message, data),
};

// Export configuration and logger
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CONFIG, Logger };
}
