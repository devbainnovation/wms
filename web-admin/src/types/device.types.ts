/**
 * Hardware Device & Component Types
 */

export type DeviceNodeType = 'STANDALONE' | 'MASTER_GATEWAY' | 'LORAWAN_NODE';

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
  relayBoards?: number | null;
  nodeType?: DeviceNodeType;
  parentEspId?: string | null;
  parentDisplayName?: string | null;
  loraDevEui?: string | null;
  loraShortAddress?: string | null;
  loraFrequencyMhz?: number | null;
  online?: boolean;
  isOnline?: boolean;
  signalRssi?: number | null;
  signalSnr?: number | null;
  batteryPercentage?: number | null;
  lastHeartbeat?: string | null;
  componentCount?: number | null;
  assignedCustomerId?: string | number | null;
  assignedCustomerName?: string | null;
}

export interface ChildNodeRequest {
  espId?: string;
  displayName: string;
  loraDevEui: string;
  loraShortAddress: string;
  loraFrequencyMhz?: number;
  fwVersion?: string;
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
  relayBoards?: number;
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
