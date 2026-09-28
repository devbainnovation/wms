import { apiClient } from '@/lib/api/axios-client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { UserProfile } from '@/types/auth.types';

/**
 * Admin Profile & Security Service
 */
export const profileService = {
  /**
   * Fetches the current logged in user's profile information.
   */
  async getProfile(): Promise<UserProfile> {
    const response = await apiClient.get<UserProfile>(API_ENDPOINTS.USER_PROFILE);
    return response.data;
  },

  /**
   * Changes the admin password.
   */
  async changePassword(payload: { oldPassword?: string; currentPassword?: string; newPassword: string }): Promise<void> {
    await apiClient.put(API_ENDPOINTS.USER_PROFILE_PASSWORD, payload);
  },
};
