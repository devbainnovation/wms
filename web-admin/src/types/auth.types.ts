/**
 * User & Authentication Types
 */

export interface AuthSession {
  token: string;
  role: string;
  userId: string;
  sessionId: string;
  username?: string;
  name?: string;
  mobile?: string;
}

export interface LoginResponse {
  token: string;
  role: string;
  userId: string | number;
  sessionId: string;
  username?: string;
  name?: string;
  mobile?: string;
  message?: string;
}

export interface UserProfile {
  userId: string | number;
  username: string;
  name?: string;
  email?: string;
  mobile?: string;
  role: string;
  active: boolean;
  createdAt?: string;
}
