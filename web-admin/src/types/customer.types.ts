/**
 * Customer Types & Payloads
 */

export interface AdminCustomerSummary {
  id: string | number;
  customerId?: string | number;
  userId?: string | number;
  name?: string;
  fullName?: string;
  username: string;
  email?: string;
  mobile?: string;
  phoneNumber?: string;
  active?: boolean;
  isActive?: boolean;
  totalDevices?: number;
  assignedDevicesCount?: number;
  createdAt?: string;

  // Address Components
  village?: string;
  addressLine1?: string;
  addressLine2?: string;
  taluka?: string;
  district?: string;
  state?: string;
  pincode?: string;
  address?: string;
  formattedAddress?: string;
  espUnitIds?: string[];
}

export interface AdminCustomerPageResult {
  items: AdminCustomerSummary[];
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;
}

export interface CreateCustomerRequest {
  fullName: string;
  phoneNumber: string;
  email: string;
  village: string;
  addressLine1: string;
  addressLine2?: string;
  taluka?: string;
  district: string;
  state: string;
  pincode: string;
  espUnitIds?: string[];
  username?: string;
  password?: string;
  active?: boolean;
}

export interface UpdateCustomerRequest {
  fullName: string;
  phoneNumber: string;
  email: string;
  village: string;
  addressLine1: string;
  addressLine2?: string;
  taluka?: string;
  district: string;
  state: string;
  pincode: string;
  active?: boolean;
}

export interface AdminCustomerAssignedDevice {
  deviceId: string | number;
  espId: string;
  displayName: string;
  macAddress: string;
  active: boolean;
  assignedAt?: string;
}

export interface AdminCustomerAssignedDevicePageResult {
  items: AdminCustomerAssignedDevice[];
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;
}

export interface AssignDevicesRequest {
  deviceIds?: (string | number)[];
  espIds?: string[];
}
