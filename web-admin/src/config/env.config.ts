/**
 * Environment & Application Configuration
 * Centralizes all environment variables with fallbacks and type-safety.
 */
export const ENV = {
  /**
   * Base URL for the Backend API.
   * Defaults to the live cloud backend if not specified in .env.local.
   */
  API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://54.144.84.217:8080',

  /**
   * Application Display Name.
   */
  APP_NAME: process.env.NEXT_PUBLIC_APP_NAME || 'Digital Water Management System',

  /**
   * Request Timeout in Milliseconds (60s default).
   */
  API_TIMEOUT: Number(process.env.NEXT_PUBLIC_API_TIMEOUT) || 60000,

  /**
   * Local Storage Key for Auth Token.
   */
  AUTH_TOKEN_KEY: process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY || 'wms_admin_auth_token',

  /**
   * Local Storage Key for User Session Data.
   */
  USER_SESSION_KEY: process.env.NEXT_PUBLIC_USER_SESSION_KEY || 'wms_admin_session',
} as const;
