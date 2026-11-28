import { apiClient } from '@/lib/api/axios-client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import {
  AdminDevicePageResult,
  AdminDeviceSummary,
  AdminDeviceRequest,
  AdminDeviceComponent,
  AdminDeviceComponentRequest,
  ChildNodeRequest,
  MotorSettingsResponse,
  MotorInterlockRequest,
} from '@/types/device.types';

/**
 * Device & Hardware Management Service
 * Handles device registration, maintenance, unassigned queries, schedules, and component mappings.
 */
export const deviceService = {
  /**
   * Fetches paginated devices inventory.
   */
  async getDevices(page = 0, size = 20): Promise<AdminDevicePageResult> {
    const response = await apiClient.get(API_ENDPOINTS.ADMIN_DEVICES, {
      params: { page, size },
    });
    const data = response.data;

    if (Array.isArray(data)) {
      return {
        items: data as AdminDeviceSummary[],
        page,
        size,
        totalPages: 1,
        totalElements: data.length,
      };
    }

    const content = data?.content || data?.items || data?.data || [];
    return {
      items: (Array.isArray(content) ? content : []) as AdminDeviceSummary[],
      page: Number(data?.number ?? page),
      size: Number(data?.size ?? size),
      totalPages: Math.max(1, Number(data?.totalPages ?? 1)),
      totalElements: Number(data?.totalElements ?? (Array.isArray(content) ? content.length : 0)),
    };
  },

  /**
   * Fetches unassigned devices list.
   */
  async getUnassignedDevices(): Promise<AdminDevicePageResult> {
    const response = await apiClient.get(API_ENDPOINTS.ADMIN_UNASSIGNED_DEVICES);
    const data = response.data;
    const items = Array.isArray(data) ? data : (data?.content || []);

    return {
      items: items as AdminDeviceSummary[],
      page: 0,
      size: items.length,
      totalPages: 1,
      totalElements: items.length,
    };
  },

  /**
   * Registers a new device to the system.
   */
  async registerDevice(payload: AdminDeviceRequest): Promise<void> {
    await apiClient.post(API_ENDPOINTS.ADMIN_DEVICES, payload);
  },

  /**
   * Updates an existing hardware device.
   */
  async updateDevice(id: string | number, payload: AdminDeviceRequest): Promise<void> {
    await apiClient.put(API_ENDPOINTS.ADMIN_DEVICE_BY_ID(id), payload);
  },

  /**
   * Deletes a hardware device.
   */
  async deleteDevice(id: string | number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.ADMIN_DEVICE_BY_ID(id));
  },

  /**
   * Resets all automation schedules on a device.
   */
  async resetDeviceSchedules(espId: string): Promise<string> {
    const response = await apiClient.delete(API_ENDPOINTS.ADMIN_DEVICE_SCHEDULES_RESET(espId));
    return response.data?.message || 'Device schedules reset successfully.';
  },

  // ---------------------------------------------------------------------------
  // DEVICE COMPONENTS (VALVES, SENSORS, MOTORS)
  // ---------------------------------------------------------------------------

  async getDeviceComponents(espId: string | number): Promise<AdminDeviceComponent[]> {
    const response = await apiClient.get(API_ENDPOINTS.ADMIN_DEVICE_COMPONENTS(espId));
    const data = response.data;
    const rawList = Array.isArray(data) ? data : (data?.content || []);
    return rawList.map((item: Record<string, unknown>) => {
      const id = item.id ?? item.compId ?? item.componentId ?? item.gpioPin;
      return {
        ...item,
        id,
        compId: item.compId ?? id,
        componentId: item.componentId ?? id,
      } as AdminDeviceComponent;
    });
  },

  /**
   * Adds a new component to a device.
   */
  async addComponent(espId: string | number, payload: AdminDeviceComponentRequest): Promise<void> {
    await apiClient.post(API_ENDPOINTS.ADMIN_DEVICE_COMPONENTS(espId), {
      ...payload,
      isActive: payload.isActive ?? payload.active,
    });
  },

  /**
   * Updates an existing component.
   */
  async updateComponent(
    espId: string | number,
    compId: string | number,
    payload: AdminDeviceComponentRequest
  ): Promise<void> {
    await apiClient.put(API_ENDPOINTS.ADMIN_DEVICE_COMPONENT_BY_ID(espId, compId), {
      ...payload,
      isActive: payload.isActive ?? payload.active,
    });
  },

  /**
   * Deletes a component from a device.
   */
  async deleteComponent(espId: string | number, compId: string | number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.ADMIN_DEVICE_COMPONENT_BY_ID(espId, compId));
  },

  // ---------------------------------------------------------------------------
  // LORA CHILD NODES (UNDER MASTER GATEWAY)
  // ---------------------------------------------------------------------------

  /**
   * Lists all child LoRa nodes paired under a Master Gateway.
   */
  async getChildNodes(masterEspId: string | number): Promise<AdminDeviceSummary[]> {
    const response = await apiClient.get(API_ENDPOINTS.ADMIN_DEVICE_NODES(masterEspId));
    const data = response.data;
    return (Array.isArray(data) ? data : data?.content || data?.items || []) as AdminDeviceSummary[];
  },

  /**
   * Pairs a new child LoRa node under a Master Gateway.
   */
  async registerChildNode(
    masterEspId: string | number,
    payload: ChildNodeRequest
  ): Promise<AdminDeviceSummary> {
    const response = await apiClient.post(API_ENDPOINTS.ADMIN_DEVICE_NODES(masterEspId), payload);
    return response.data as AdminDeviceSummary;
  },

  /**
   * Updates a paired child LoRa node.
   */
  async updateChildNode(
    masterEspId: string | number,
    nodeEspId: string | number,
    payload: ChildNodeRequest
  ): Promise<AdminDeviceSummary> {
    const response = await apiClient.put(
      API_ENDPOINTS.ADMIN_DEVICE_NODE_BY_ID(masterEspId, nodeEspId),
      payload
    );
    return response.data as AdminDeviceSummary;
  },

  /**
   * Deletes / unpairs a child LoRa node from a Master Gateway.
   */
  async deleteChildNode(masterEspId: string | number, nodeEspId: string | number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.ADMIN_DEVICE_NODE_BY_ID(masterEspId, nodeEspId));
  },

  /**
   * Triggers a manual full circuit/schedule/automation sync to a device.
   */
  async syncDevice(id: string | number): Promise<string> {
    const response = await apiClient.post(API_ENDPOINTS.ADMIN_DEVICE_SYNC(id));
    if (typeof response.data === 'string') return response.data;
    return response.data?.message || 'Device sync triggered successfully.';
  },

  // ---------------------------------------------------------------------------
  // MOTOR AUTOMATION & VALVE INTERLOCK
  // ---------------------------------------------------------------------------

  /**
   * Retrieves active motor automation settings (LEVEL or VALVE_INTERLOCK).
   */
  async getMotorSettings(motorId: string | number): Promise<MotorSettingsResponse> {
    const response = await apiClient.get(API_ENDPOINTS.CUSTOMER_MOTOR_SETTINGS, {
      params: { motorId },
    });
    return response.data as MotorSettingsResponse;
  },

  /**
   * Configures motor-valve interlock sequencing rules.
   */
  async updateMotorInterlock(payload: MotorInterlockRequest): Promise<string> {
    const response = await apiClient.put(API_ENDPOINTS.CUSTOMER_MOTOR_INTERLOCK, payload);
    if (typeof response.data === 'string') return response.data;
    return response.data?.message || 'Motor interlock settings updated.';
  },
};
