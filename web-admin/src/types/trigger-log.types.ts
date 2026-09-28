import { AdminComponentType } from './device.types';

/**
 * Trigger Log & Audit Types
 */

export type TriggerType = 'MANUAL' | 'SCHEDULED' | 'AUTO' | 'AUTO_CUTOFF';

export interface TriggerLog {
  logId: number;
  espId: string;
  componentId: number;
  componentName: string;
  componentType: AdminComponentType;
  action: string;
  status: string;
  triggeredAt: string;
  confirmedAt?: string | null;
  durationMins?: number | null;
  triggerType: TriggerType;
  notes?: string | null;
  triggeredBy?: string | null;
  triggeredByUsername?: string | null;
  actorName?: string | null;
  scheduleId?: number | null;
}

export interface TriggerLogQuery {
  page?: number;
  size?: number;
  espId?: string;
  triggerType?: TriggerType | '';
  componentType?: AdminComponentType | '';
  actorId?: string;
  startTime?: string;
  endTime?: string;
}

export interface TriggerLogPageResult {
  items: TriggerLog[];
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;
}
