import { apiClient } from '@/lib/api/axios-client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import {
  AdminCustomerPageResult,
  AdminCustomerSummary,
  CreateCustomerRequest,
  UpdateCustomerRequest,
  AdminCustomerAssignedDevicePageResult,
  AdminCustomerAssignedDevice,
} from '@/types/customer.types';
import { AdminUnassignedDevice } from '@/types/device.types';

/**
 * Formats a customer's address from its individual parts (village, addressLine1, district, etc.)
 */
export function formatCustomerAddress(cust: AdminCustomerSummary): string {
  const parts = [
    cust.village,
    cust.addressLine1,
    cust.addressLine2,
    cust.taluka,
    cust.district,
    cust.state,
    cust.pincode,
  ]
    .map((p) => (p || '').trim())
    .filter(Boolean);

  if (parts.length > 0) return parts.join(', ');
  if (cust.address?.trim()) return cust.address.trim();
  return 'No address specified';
}

function normalizeCustomer(raw: Record<string, unknown>): AdminCustomerSummary {
  const name = String(raw.fullName || raw.name || 'Unnamed Customer');
  const mobile = String(raw.phoneNumber || raw.mobile || '');
  const village = String(raw.village || raw.city || '');
  const addressLine1 = String(raw.addressLine1 || raw.address1 || raw.address || '');
  const addressLine2 = String(raw.addressLine2 || raw.address2 || '');
  const taluka = String(raw.taluka || raw.tehsil || '');
  const district = String(raw.district || raw.districtName || '');
  const state = String(raw.state || raw.stateName || '');
  const pincode = String(raw.pincode || raw.pinCode || raw.postalCode || '');

  const parts = [village, addressLine1, addressLine2, taluka, district, state, pincode]
    .map((p) => p.trim())
    .filter(Boolean);

  const formattedAddress = parts.length > 0 ? parts.join(', ') : (addressLine1 || 'No address specified');

  return {
    ...raw,
    id: (raw.id ?? raw.customerId ?? raw.userId ?? '') as string | number,
    name,
    fullName: name,
    username: String(raw.username || raw.userName || ''),
    mobile,
    phoneNumber: mobile,
    email: String(raw.email || raw.mail || ''),
    village,
    addressLine1,
    addressLine2,
    taluka,
    district,
    state,
    pincode,
    address: formattedAddress,
    formattedAddress,
    active: (raw.active ?? raw.isActive ?? true) === true,
  };
}

/**
 * Customer Management Service
 * Handles customer CRUD operations, assigned devices, and device allocation.
 */
export const customerService = {
  /**
   * Fetches paginated customers with optional search filtering.
   */
  async getCustomers(page = 0, size = 10, search = ''): Promise<AdminCustomerPageResult> {
    const params: Record<string, string | number> = { page, size };
    if (search.trim()) {
      params.search = search.trim();
    }

    const response = await apiClient.get(API_ENDPOINTS.ADMIN_CUSTOMERS, { params });
    const data = response.data;

    // Handle direct list response
    if (Array.isArray(data)) {
      const items = data.map((item) => normalizeCustomer(item as Record<string, unknown>));
      return {
        items,
        page,
        size,
        totalPages: 1,
        totalElements: items.length,
      };
    }

    const content = data?.content || data?.items || data?.data || [];
    const items = (Array.isArray(content) ? content : []).map((item) =>
      normalizeCustomer(item as Record<string, unknown>)
    );

    return {
      items,
      page: Number(data?.number ?? page),
      size: Number(data?.size ?? size),
      totalPages: Math.max(1, Number(data?.totalPages ?? 1)),
      totalElements: Number(data?.totalElements ?? items.length),
    };
  },

  /**
   * Fetches a customer by ID.
   */
  async getCustomerById(id: string | number): Promise<AdminCustomerSummary> {
    const response = await apiClient.get(API_ENDPOINTS.ADMIN_CUSTOMER_BY_ID(id));
    return response.data;
  },

  /**
   * Creates a new customer account.
   */
  async createCustomer(payload: CreateCustomerRequest): Promise<void> {
    await apiClient.post(API_ENDPOINTS.ADMIN_CUSTOMERS, payload);
  },

  /**
   * Updates existing customer details.
   */
  async updateCustomer(customerId: string | number, payload: UpdateCustomerRequest): Promise<void> {
    await apiClient.put(API_ENDPOINTS.ADMIN_CUSTOMER_BY_ID(customerId), payload);
  },

  /**
   * Deletes a customer account.
   */
  async deleteCustomer(customerId: string | number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.ADMIN_CUSTOMER_USER_BY_ID(customerId));
  },

  /**
   * Fetches devices assigned to a customer.
   */
  async getCustomerDevices(
    customerId: string | number,
    page = 0,
    size = 10
  ): Promise<AdminCustomerAssignedDevicePageResult> {
    const response = await apiClient.get(API_ENDPOINTS.ADMIN_CUSTOMER_DEVICES(customerId), {
      params: { page, size },
    });
    const data = response.data;

    if (Array.isArray(data)) {
      return {
        items: data as AdminCustomerAssignedDevice[],
        page,
        size,
        totalPages: 1,
        totalElements: data.length,
      };
    }

    const content = data?.content || data?.items || data?.data || [];
    return {
      items: (Array.isArray(content) ? content : []) as AdminCustomerAssignedDevice[],
      page: Number(data?.number ?? page),
      size: Number(data?.size ?? size),
      totalPages: Math.max(1, Number(data?.totalPages ?? 1)),
      totalElements: Number(data?.totalElements ?? (Array.isArray(content) ? content.length : 0)),
    };
  },

  /**
   * Fetches unassigned hardware devices available for customer allocation.
   */
  async getUnassignedDevices(): Promise<AdminUnassignedDevice[]> {
    const response = await apiClient.get(API_ENDPOINTS.ADMIN_UNASSIGNED_DEVICES);
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (data?.content && Array.isArray(data.content)) return data.content;
    return [];
  },

  /**
   * Assigns devices to a customer.
   */
  async assignDevices(
    customerId: string | number,
    payload: { userId?: string | number; espUnitIds: string[] }
  ): Promise<void> {
    await apiClient.post(API_ENDPOINTS.ADMIN_CUSTOMER_DEVICES(customerId), {
      userId: payload.userId ?? String(customerId),
      espUnitIds: payload.espUnitIds,
    });
  },

  /**
   * Unassigns a device from its customer.
   */
  async unassignDevice(espId: string): Promise<string> {
    const response = await apiClient.put(API_ENDPOINTS.ADMIN_DEVICE_UNASSIGN(espId));
    return response.data?.message || 'Device unassigned successfully.';
  },
};
