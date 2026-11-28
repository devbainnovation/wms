'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customerService } from '@/services/customer.service';
import { AdminCustomerAssignedDevice } from '@/types/customer.types';
import { AdminUnassignedDevice } from '@/types/device.types';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { ErrorState } from '@/components/common/error-state';
import { toast } from 'sonner';
import { getErrorMessage, formatDateTime } from '@/lib/utils';
import {
  ArrowLeft,
  Cpu,
  Plus,
  Link2Off,
  Sliders,
  CheckCircle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

export default function CustomerDevicesPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const customerId = params.id as string;

  const [page, setPage] = useState(0);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [isUnassignOpen, setIsUnassignOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<AdminCustomerAssignedDevice | null>(null);
  const [selectedEspIds, setSelectedEspIds] = useState<string[]>([]);

  // Query Customer's Assigned Devices
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['admin-customer-devices', customerId, page],
    queryFn: () => customerService.getCustomerDevices(customerId, page, 10),
    enabled: Boolean(customerId),
  });

  // Query Available Unassigned Devices
  const { data: unassignedDevices, isLoading: isLoadingUnassigned, refetch: refetchUnassigned } = useQuery({
    queryKey: ['admin-unassigned-devices-list'],
    queryFn: () => customerService.getUnassignedDevices(),
    enabled: isAssignOpen,
  });

  // Assign Devices Mutation
  const assignMutation = useMutation({
    mutationFn: (espUnitIds: string[]) =>
      customerService.assignDevices(customerId, { userId: customerId, espUnitIds }),
    onSuccess: () => {
      toast.success('Devices assigned successfully!');
      setIsAssignOpen(false);
      setSelectedEspIds([]);
      queryClient.invalidateQueries({ queryKey: ['admin-customer-devices', customerId] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-summary'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to assign devices.'));
    },
  });

  // Unassign Device Mutation
  const unassignMutation = useMutation({
    mutationFn: (espId: string) => customerService.unassignDevice(espId),
    onSuccess: (msg) => {
      toast.success(msg || 'Device unassigned successfully!');
      setIsUnassignOpen(false);
      setSelectedDevice(null);
      queryClient.invalidateQueries({ queryKey: ['admin-customer-devices', customerId] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-summary'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to unassign device.'));
    },
  });

  const handleToggleSelectEsp = (espId: string) => {
    setSelectedEspIds((prev) =>
      prev.includes(espId) ? prev.filter((id) => id !== espId) : [...prev, espId]
    );
  };

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedEspIds.length === 0) {
      toast.error('Please select at least one device to assign.');
      return;
    }
    assignMutation.mutate(selectedEspIds);
  };

  return (
    <div className="space-y-6">
      {/* Back Button & Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.push('/customers')}
            title="Back to Customers"
          >
            <ArrowLeft size={18} />
          </Button>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <Cpu className="text-teal-600" size={26} />
              Assigned Devices (Customer ID #{customerId})
            </h2>
            <p className="text-xs text-slate-500">
              Manage telemetry hardware, actuators, and sensor controllers allocated to this account.
            </p>
          </div>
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
            size="sm"
            onClick={() => {
              setSelectedEspIds([]);
              setIsAssignOpen(true);
            }}
            leftIcon={<Plus size={16} />}
          >
            Assign Device
          </Button>
        </div>
      </div>

      {/* Devices Table */}
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <>
          <Table
            isLoading={isLoading}
            isEmpty={!isLoading && (!data?.items || data.items.length === 0)}
            emptyMessage="No devices currently assigned to this customer."
          >
            <TableHeader>
              <TableRow>
                <TableHead>ESP ID / Device Name</TableHead>
                <TableHead>MAC Address</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Assigned On</TableHead>
                <TableHead>Components</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((dev, index) => (
                <TableRow key={dev.espId || String(dev.deviceId ?? `dev-${index}`)}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 font-bold text-xs border border-cyan-200">
                        <Cpu size={16} />
                      </div>
                      <div>
                        <div className="font-bold text-slate-900">{dev.displayName || 'Hardware Controller'}</div>
                        <div className="font-mono text-xs text-slate-500">{dev.espId}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-xs text-slate-600 font-medium">{dev.macAddress || 'N/A'}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={dev.active ? 'success' : 'danger'}>
                      {dev.active ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-slate-500">
                      {dev.assignedAt ? formatDateTime(dev.assignedAt) : 'Active'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push(`/devices/${dev.espId || dev.deviceId}/components`)}
                      leftIcon={<Sliders size={14} className="text-teal-600" />}
                    >
                      GPIO & Components
                    </Button>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedDevice(dev);
                        setIsUnassignOpen(true);
                      }}
                      className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                      leftIcon={<Link2Off size={14} />}
                    >
                      Unassign
                    </Button>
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

      {/* ASSIGN DEVICE MODAL */}
      <Modal
        isOpen={isAssignOpen}
        onClose={() => setIsAssignOpen(false)}
        title="Assign Hardware to Customer"
        description="Select from currently available unassigned devices."
        maxWidth="lg"
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          {isLoadingUnassigned ? (
            <div className="py-8 text-center text-sm text-slate-500">Loading unassigned devices...</div>
          ) : !unassignedDevices || unassignedDevices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
              <AlertCircle size={28} className="mx-auto text-amber-500 mb-2" />
              <p className="text-sm font-bold text-slate-700">No Unassigned Devices Available</p>
              <p className="text-xs text-slate-400 mt-1">Register new hardware in the Devices menu first.</p>
            </div>
          ) : (
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200">
              {unassignedDevices.map((dev: AdminUnassignedDevice) => {
                const id = dev.espId || String(dev.deviceId);
                const isChecked = selectedEspIds.includes(id);

                return (
                  <label
                    key={id}
                    className="flex cursor-pointer items-center justify-between p-3.5 hover:bg-teal-50/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleSelectEsp(id)}
                        className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <div>
                        <p className="text-sm font-bold text-slate-800">{dev.displayName}</p>
                        <p className="font-mono text-xs text-slate-400">ESP: {id} | MAC: {dev.macAddress}</p>
                      </div>
                    </div>
                    <Badge variant={dev.active ? 'success' : 'neutral'} size="sm">
                      {dev.active ? 'Operational' : 'Idle'}
                    </Badge>
                  </label>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <span className="text-xs font-semibold text-slate-600">
              Selected: {selectedEspIds.length} device(s)
            </span>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setIsAssignOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                isLoading={assignMutation.isPending}
                disabled={selectedEspIds.length === 0}
              >
                Assign Selected
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* UNASSIGN CONFIRMATION DIALOG */}
      <ConfirmDialog
        isOpen={isUnassignOpen}
        onClose={() => setIsUnassignOpen(false)}
        onConfirm={() => {
          if (!selectedDevice) return;
          const espId = selectedDevice.espId || String(selectedDevice.deviceId);
          if (espId) unassignMutation.mutate(espId);
        }}
        isLoading={unassignMutation.isPending}
        title="Unassign Hardware Device"
        message={`Are you sure you want to unassign device "${selectedDevice?.displayName} (${selectedDevice?.espId})"? It will return to the unassigned hardware pool.`}
        confirmText="Unassign Device"
      />
    </div>
  );
}
