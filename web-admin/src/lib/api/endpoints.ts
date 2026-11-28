/**
 * Central API Endpoints dictionary matching the WMS backend
 */
export const API_ENDPOINTS = {
  // Authentication
  AUTH_LOGIN: '/api/auth/login',
  AUTH_SEND_OTP: '/api/auth/send-otp',
  AUTH_CHECK_MOBILE: '/api/auth/check-mobile',
  AUTH_VERIFY_OTP: '/api/auth/verify-otp',
  AUTH_LOGOUT: (sessionId: string) => `/api/auth/logout/${sessionId}`,

  // Dashboard Summary
  ADMIN_DASHBOARD_SUMMARY: '/api/admin/system/dashboard',

  // Customers
  ADMIN_CUSTOMERS: '/api/admin/customers',
  ADMIN_CUSTOMER_BY_ID: (id: string | number) => `/api/admin/customers/${id}`,
  ADMIN_CUSTOMER_USER_BY_ID: (userId: string | number) => `/api/admin/customers/${userId}`,
  ADMIN_CUSTOMER_DEVICES: (id: string | number) => `/api/admin/customers/${id}/devices`,

  // Devices & Hardware
  ADMIN_DEVICES: '/api/admin/devices',
  ADMIN_DEVICE_BY_ID: (id: string | number) => `/api/admin/devices/${id}`,
  ADMIN_UNASSIGNED_DEVICES: '/api/admin/devices/unassigned',
  ADMIN_DEVICE_SCHEDULES_RESET: (espId: string) => `/api/admin/devices/${espId}/schedules`,
  ADMIN_DEVICE_UNASSIGN: (espId: string) => `/api/admin/devices/${espId}/unassign`,
  ADMIN_DEVICE_NODES: (masterEspId: string | number) => `/api/admin/devices/${masterEspId}/nodes`,
  ADMIN_DEVICE_NODE_BY_ID: (masterEspId: string | number, nodeEspId: string | number) =>
    `/api/admin/devices/${masterEspId}/nodes/${nodeEspId}`,
  ADMIN_DEVICE_SYNC: (id: string | number) => `/api/admin/devices/${id}/sync`,

  // Customer Motor Automation & Interlock
  CUSTOMER_MOTOR_SETTINGS: '/api/customer/devices/motor-settings',
  CUSTOMER_MOTOR_INTERLOCK: '/api/customer/devices/motor-settings/interlock',

  // Device Components (Valves, Sensors, Motors)
  ADMIN_DEVICE_COMPONENTS: (espId: string | number) => `/api/admin/devices/${espId}/components`,
  ADMIN_DEVICE_COMPONENT_BY_ID: (espId: string | number, compId: string | number) =>
    `/api/admin/devices/${espId}/components/${compId}`,

  // Trigger Logs (Super Admin)
  ADMIN_TRIGGER_LOGS: '/api/admin/trigger-logs',

  // Profile & Password
  USER_PROFILE: '/api/user/profile',
  USER_PROFILE_PASSWORD: '/api/user/profile/password',
} as const;
