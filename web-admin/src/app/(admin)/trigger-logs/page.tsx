'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { triggerLogService } from '@/services/trigger-log.service';
import { TriggerLogQuery, TriggerType } from '@/types/trigger-log.types';
import { AdminComponentType } from '@/types/device.types';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ErrorState } from '@/components/common/error-state';
import { toast } from 'sonner';
import { formatDateTime } from '@/lib/utils';
import {
  FileClock,
  Download,
  Filter,
  RefreshCw,
  Search,
  RotateCcw,
  Clock,
  User,
  Activity,
  Cpu,
  ChevronDown,
} from 'lucide-react';

export default function TriggerLogsPage() {
  const [page, setPage] = useState(0);

  // Filter Form State
  const [filters, setFilters] = useState<TriggerLogQuery>({
    espId: '',
    triggerType: '',
    componentType: '',
    actorId: '',
    startTime: '',
    endTime: '',
  });

  const [appliedFilters, setAppliedFilters] = useState<TriggerLogQuery>({
    espId: '',
    triggerType: '',
    componentType: '',
    actorId: '',
    startTime: '',
    endTime: '',
  });

  // Query Trigger Logs
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['admin-trigger-logs', page, appliedFilters],
    queryFn: () =>
      triggerLogService.getTriggerLogs({
        ...appliedFilters,
        page,
        size: 20,
      }),
  });

  const handleApplyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    setAppliedFilters({ ...filters });
  };

  const handleResetFilters = () => {
    const emptyFilters: TriggerLogQuery = {
      espId: '',
      triggerType: '',
      componentType: '',
      actorId: '',
      startTime: '',
      endTime: '',
    };
    setFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
    setPage(0);
  };

  const handleExportPdf = () => {
    if (!data?.items || data.items.length === 0) {
      toast.error('No logs available to export.');
      return;
    }
    try {
      triggerLogService.exportToPdf(data.items, 'Digital WMS - Trigger Logs Audit Report');
      toast.success('PDF report generated and downloaded!');
    } catch {
      toast.error('Failed to generate PDF report.');
    }
  };

  const getTriggerTypeBadge = (type: TriggerType) => {
    switch (type) {
      case 'MANUAL':
        return <Badge variant="warning" size="sm">MANUAL</Badge>;
      case 'SCHEDULED':
        return <Badge variant="primary" size="sm">SCHEDULED</Badge>;
      case 'AUTO':
        return <Badge variant="info" size="sm">AUTO</Badge>;
      case 'AUTO_CUTOFF':
        return <Badge variant="danger" size="sm">CUTOFF</Badge>;
      default:
        return <Badge variant="neutral" size="sm">{type}</Badge>;
    }
  };

  const getActionBadge = (action: string) => {
    const upper = (action || '').toUpperCase();
    if (upper === 'ON') return <Badge variant="success" size="sm">ON</Badge>;
    if (upper === 'OFF') return <Badge variant="danger" size="sm">OFF</Badge>;
    return <Badge variant="neutral" size="sm">{action}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <FileClock className="text-teal-600" size={26} />
            Trigger Logs & Audit History
          </h2>
          <p className="text-xs text-slate-500">
            Real-time audit log of manual toggles, timer schedules, and autonomous tank cutoff events.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            isLoading={isFetching}
            leftIcon={<RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />}
          >
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleExportPdf}
            disabled={!data?.items || data.items.length === 0}
            leftIcon={<Download size={16} />}
          >
            Export PDF Report
          </Button>
        </div>
      </div>

      {/* Multi-Filter Form */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <form onSubmit={handleApplyFilters} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <Input
              label="ESP Hardware ID"
              placeholder="e.g. ESP-EC571B84"
              value={filters.espId || ''}
              onChange={(e) => setFilters({ ...filters, espId: e.target.value })}
            />

            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                Trigger Mode
              </label>
              <div className="relative">
                <select
                  value={filters.triggerType || ''}
                  onChange={(e) => setFilters({ ...filters, triggerType: e.target.value as TriggerType | '' })}
                  className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-9 text-sm text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                >
                  <option value="">All Modes</option>
                  <option value="MANUAL">Manual Toggle</option>
                  <option value="SCHEDULED">Scheduled Timer</option>
                  <option value="AUTO">Auto Smart</option>
                  <option value="AUTO_CUTOFF">Auto Cut-Off</option>
                </select>
                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>

            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                Component Type
              </label>
              <div className="relative">
                <select
                  value={filters.componentType || ''}
                  onChange={(e) => setFilters({ ...filters, componentType: e.target.value as AdminComponentType | '' })}
                  className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-9 text-sm text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                >
                  <option value="">All Components</option>
                  <option value="VALVE">Valve</option>
                  <option value="SENSOR">Sensor</option>
                  <option value="MOTOR">Motor / Pump</option>
                </select>
                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>

            <Input
              label="Actor / User ID"
              placeholder="e.g. vipul"
              value={filters.actorId || ''}
              onChange={(e) => setFilters({ ...filters, actorId: e.target.value })}
            />

            <Input
              label="Start Date"
              type="date"
              value={filters.startTime || ''}
              onChange={(e) => setFilters({ ...filters, startTime: e.target.value })}
            />

            <Input
              label="End Date"
              type="date"
              value={filters.endTime || ''}
              onChange={(e) => setFilters({ ...filters, endTime: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              leftIcon={<RotateCcw size={14} />}
            >
              Reset Filters
            </Button>
            <Button type="submit" size="sm" leftIcon={<Search size={14} />}>
              Apply Filters
            </Button>
          </div>
        </form>
      </div>

      {/* Logs Data Table */}
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <>
          <Table
            isLoading={isLoading}
            isEmpty={!isLoading && (!data?.items || data.items.length === 0)}
            emptyMessage="No trigger logs match your filter criteria."
          >
            <TableHeader>
              <TableRow>
                <TableHead>Log ID</TableHead>
                <TableHead>ESP Hardware Node</TableHead>
                <TableHead>Component</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Trigger Mode</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Initiated By</TableHead>
                <TableHead>Timestamp</TableHead>
                <TableHead>Execution Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((log, index) => (
                <TableRow key={log.logId ?? `log-${index}`}>
                  <TableCell>
                    <span className="font-mono text-xs font-bold text-slate-700">#{log.logId}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-800">
                      <Cpu size={14} className="text-teal-600" />
                      {log.espId}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-bold text-slate-900 text-xs">
                      {log.componentName || `Comp #${log.componentId}`}
                    </div>
                    <div className="text-[10px] text-slate-400 font-semibold">{log.componentType}</div>
                  </TableCell>
                  <TableCell>{getActionBadge(log.action)}</TableCell>
                  <TableCell>{getTriggerTypeBadge(log.triggerType)}</TableCell>
                  <TableCell>
                    <Badge variant={log.status?.toUpperCase() === 'SUCCESS' ? 'success' : 'danger'} size="sm">
                      {log.status || 'DONE'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-xs text-slate-700 font-medium">
                      <User size={12} className="text-slate-400" />
                      {log.triggeredByUsername || log.actorName || (log.scheduleId ? `Schedule #${log.scheduleId}` : 'ESP Auto')}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-xs text-slate-500 font-medium">
                      <Clock size={12} className="text-slate-400" />
                      {formatDateTime(log.triggeredAt)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-slate-500 max-w-xs truncate block" title={log.notes || ''}>
                      {log.notes || 'ESP ACK received'}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {data && (
            <Pagination
              currentPage={data.page}
              totalPages={data.totalPages}
              totalElements={data.totalElements}
              pageSize={data.size}
              onPageChange={(newPage) => setPage(newPage)}
            />
          )}
        </>
      )}
    </div>
  );
}
