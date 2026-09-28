import { apiClient } from '@/lib/api/axios-client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { TriggerLog, TriggerLogPageResult, TriggerLogQuery } from '@/types/trigger-log.types';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDateTime } from '@/lib/utils';

function formatIsoDateTime(dateStr?: string, isEnd = false): string | undefined {
  if (!dateStr || !dateStr.trim()) return undefined;
  const trimmed = dateStr.trim();
  if (trimmed.includes('T')) {
    return trimmed.split('.')[0];
  }
  return isEnd ? `${trimmed}T23:59:59` : `${trimmed}T00:00:00`;
}

/**
 * Trigger Logs & Audit Service
 * Manages autonomous/manual execution log queries and PDF report exports.
 */
export const triggerLogService = {
  /**
   * Fetches paginated trigger logs matching the given search and date filters.
   */
  async getTriggerLogs(query: TriggerLogQuery): Promise<TriggerLogPageResult> {
    const params: Record<string, string | number> = {
      page: query.page ?? 0,
      size: query.size ?? 20,
    };

    if (query.espId?.trim()) params.espId = query.espId.trim();
    if (query.triggerType) params.triggerType = query.triggerType;
    if (query.componentType) params.componentType = query.componentType;
    if (query.actorId?.trim()) params.actorId = query.actorId.trim();

    const formattedStart = formatIsoDateTime(query.startTime, false);
    if (formattedStart) params.startTime = formattedStart;

    const formattedEnd = formatIsoDateTime(query.endTime, true);
    if (formattedEnd) params.endTime = formattedEnd;

    const response = await apiClient.get(API_ENDPOINTS.ADMIN_TRIGGER_LOGS, { params });
    const data = response.data;

    if (Array.isArray(data)) {
      return {
        items: data as TriggerLog[],
        page: query.page ?? 0,
        size: query.size ?? 20,
        totalPages: 1,
        totalElements: data.length,
      };
    }

    const content = data?.content || data?.items || data?.data || [];
    return {
      items: (Array.isArray(content) ? content : []) as TriggerLog[],
      page: Number(data?.number ?? (query.page ?? 0)),
      size: Number(data?.size ?? (query.size ?? 20)),
      totalPages: Math.max(1, Number(data?.totalPages ?? 1)),
      totalElements: Number(data?.totalElements ?? (Array.isArray(content) ? content.length : 0)),
    };
  },

  /**
   * Generates and downloads a styled PDF Report of trigger logs.
   */
  exportToPdf(logs: TriggerLog[], title = 'Trigger Logs Audit Report'): void {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    // Header Title
    doc.setFontSize(18);
    doc.setTextColor(13, 124, 143); // Primary Teal color
    doc.text(title, 14, 18);

    // Generation timestamp
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generated on: ${formatDateTime(new Date())} | Total Records: ${logs.length}`, 14, 25);

    // Table Content
    const tableData = logs.map((log) => [
      log.logId.toString(),
      log.espId || 'N/A',
      `${log.componentName || 'Component'} (${log.componentType || 'N/A'})`,
      log.action || 'N/A',
      log.status || 'N/A',
      log.triggerType || 'N/A',
      log.triggeredByUsername || log.actorName || 'System',
      formatDateTime(log.triggeredAt),
      log.notes || '-',
    ]);

    autoTable(doc, {
      head: [['Log ID', 'ESP ID', 'Component', 'Action', 'Status', 'Trigger Type', 'Triggered By', 'Date/Time', 'Notes']],
      body: tableData,
      startY: 30,
      theme: 'grid',
      headStyles: {
        fillColor: [13, 124, 143],
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 9,
      },
      bodyStyles: {
        fontSize: 8,
        textColor: 51,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      margin: { left: 14, right: 14 },
    });

    const timestamp = new Date().toISOString().slice(0, 10);
    doc.save(`wms_trigger_logs_${timestamp}.pdf`);
  },
};
