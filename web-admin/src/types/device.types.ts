/**
 * Hardware Device & Component Types
 */

export interface AdminDeviceSummary {
  id: string | number;
  espId?: string;
  deviceId?: string | number;
  displayName: string;
  macAddress: string;
  fwVersion: string;
  isActive: boolean;
  active?: boolean;
  amcExpiry?: string | null;
  rechargeExpiry?: string | null;
  simCardNumber?: string | null;
  networkProvider?: string | null;
  planExpiry?: string | null;
  assignedCustomerId?: string | number | null;
  assignedCustomerName?: string | null;
}

export interface AdminDevicePageResult {
  items: AdminDeviceSummary[];
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;
}

export interface AdminDeviceRequest {
  macAddress: string;
  displayName: string;
  fwVersion: string;
  amcExpiry: string;
  rechargeExpiry: string;
  isActive: boolean;
  simCardNumber?: string;
  networkProvider?: string;
  planExpiry?: string;
}

export type AdminComponentType = 'VALVE' | 'SENSOR' | 'MOTOR';

export interface AdminDeviceComponent {
  id?: string | number;
  compId?: string | number;
  componentId?: string | number;
  type: AdminComponentType;
  gpioPin: number;
  name: string;
  installedArea: string;
  active: boolean;
}

export interface AdminDeviceComponentRequest {
  type: AdminComponentType;
  gpioPin: number;
  name: string;
  installedArea: string;
  active: boolean;
}

export interface AdminUnassignedDevice {
  deviceId: string | number;
  espId?: string;
  displayName: string;
  macAddress: string;
  active: boolean;
}
