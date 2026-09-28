import { apiClient } from '@/lib/api/axios-client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { LoginResponse } from '@/types/auth.types';

export interface LoginCredentials {
  mobileOrUsername: string;
  password?: string;
  otp?: string;
}

/**
 * Authentication Service
 * Manages admin authentication, login with password/OTP, and session logout.
 */
export const authService = {
  /**
   * Log in using Username / Mobile and Password.
   */
  async loginWithPassword(credentials: { username: string; password: string }): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>(API_ENDPOINTS.AUTH_LOGIN, credentials);
    return response.data;
  },

  /**
   * Check if a mobile number is registered.
   */
  async checkMobile(mobile: string): Promise<{ exists: boolean; message?: string }> {
    const response = await apiClient.post(API_ENDPOINTS.AUTH_CHECK_MOBILE, { mobile });
    return response.data;
  },

  /**
   * Request OTP to be sent to a registered mobile number.
   */
  async sendOtp(mobile: string): Promise<{ success: boolean; message?: string }> {
    const response = await apiClient.post(API_ENDPOINTS.AUTH_SEND_OTP, { mobile });
    return response.data;
  },

  /**
   * Verify mobile OTP and log in.
   */
  async verifyOtp(payload: { mobile: string; otp: string }): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>(API_ENDPOINTS.AUTH_VERIFY_OTP, payload);
    return response.data;
  },

  /**
   * Terminate admin session on the backend.
   */
  async logout(sessionId?: string): Promise<void> {
    if (!sessionId) return;
    try {
      await apiClient.post(API_ENDPOINTS.AUTH_LOGOUT(sessionId));
    } catch {
      // Gracefully ignore logout network failures
    }
  },
};
