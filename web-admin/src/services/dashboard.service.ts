import { apiClient } from '@/lib/api/axios-client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { AdminDashboardSummary } from '@/types/dashboard.types';

/**
 * Dashboard Overview Service
 * Fetches high-level telemetry and system health metrics for devices & customers.
 */
export const dashboardService = {
  /**
   * Fetches overall system metrics, counting total active/inactive/unassigned devices & customers.
   */
  async getSummary(): Promise<AdminDashboardSummary> {
    const [summaryRes, unassignedRes] = await Promise.all([
      apiClient.get(API_ENDPOINTS.ADMIN_DASHBOARD_SUMMARY),
      apiClient.get(API_ENDPOINTS.ADMIN_UNASSIGNED_DEVICES).catch(() => ({ data: [] })),
    ]);

    const data = summaryRes.data || {};
    let unassignedCount = 0;

    if (Array.isArray(unassignedRes.data)) {
      unassignedCount = unassignedRes.data.length;
    } else if (unassignedRes.data?.content && Array.isArray(unassignedRes.data.content)) {
      unassignedCount = unassignedRes.data.content.length;
    }

    return {
      totalDevices: Number(data.totalDevices) || 0,
      totalActiveDevices: Number(data.totalActiveDevices) || 0,
      totalInactiveDevices: Number(data.totalInactiveDevices) || 0,
      totalUnassignedDevices: unassignedCount || Number(data.totalUnassignedDevices) || 0,
      totalCustomers: Number(data.totalCustomers) || 0,
      totalActiveCustomers: Number(data.totalActiveCustomers) || 0,
      totalInactiveCustomers: Number(data.totalInactiveCustomers) || 0,
      totalUnassignedCustomers: Number(data.totalUnassignedCustomers) || 0,
    };
  },
};
