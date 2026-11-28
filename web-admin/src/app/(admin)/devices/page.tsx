'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { deviceService } from '@/services/device.service';
import { AdminDeviceSummary, AdminDeviceRequest } from '@/types/device.types';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { ErrorState } from '@/components/common/error-state';
import { toast } from 'sonner';
import { getErrorMessage, formatDate } from '@/lib/utils';
import {
  Cpu,
  Plus,
  Sliders,
  RotateCcw,
  Edit2,
  Trash2,
  Filter,
  RefreshCw,
  Signal,
  Calendar,
  Radio,
} from 'lucide-react';

export default function DevicesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const isUnassignedFilter = searchParams.get('filter') === 'unassigned';
  const [activeTab, setActiveTab] = useState<'all' | 'unassigned'>(isUnassignedFilter ? 'unassigned' : 'all');
  const [page, setPage] = useState(0);

  // Modal States
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<AdminDeviceSummary | null>(null);

  // Form State
  const [formData, setFormData] = useState<AdminDeviceRequest>({
    macAddress: '',
    displayName: '',
    fwVersion: '1.0.0',
    amcExpiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    rechargeExpiry: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    isActive: true,
    simCardNumber: '',
    networkProvider: '',
    planExpiry: '',
    relayBoards: 0,
  });

  useEffect(() => {
    if (isUnassignedFilter) {
      setActiveTab('unassigned');
    }
  }, [isUnassignedFilter]);

  // Query Devices (All vs Unassigned)
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['admin-devices', activeTab, page],
    queryFn: () => (activeTab === 'unassigned' ? deviceService.getUnassignedDevices() : deviceService.getDevices(page, 15)),
  });

  // Register Device Mutation
  const registerMutation = useMutation({
    mutationFn: (payload: AdminDeviceRequest) => deviceService.registerDevice(payload),
    onSuccess: () => {
      toast.success('Device registered successfully!');
      setIsRegisterOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['admin-devices'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-summary'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Device registration failed.'));
    },
  });

  // Update Device Mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string | number; payload: AdminDeviceRequest }) =>
      deviceService.updateDevice(id, payload),
    onSuccess: () => {
      toast.success('Device updated successfully!');
      setIsEditOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['admin-devices'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Device update failed.'));
    },
  });

  // Delete Device Mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string | number) => deviceService.deleteDevice(id),
    onSuccess: () => {
      toast.success('Device removed successfully!');
      setIsDeleteOpen(false);
      setSelectedDevice(null);
      queryClient.invalidateQueries({ queryKey: ['admin-devices'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-summary'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to delete device.'));
    },
  });

  // Reset Schedules Mutation
  const resetMutation = useMutation({
    mutationFn: (espId: string) => deviceService.resetDeviceSchedules(espId),
    onSuccess: (msg) => {
      toast.success(msg || 'Schedules reset successfully!');
      setIsResetOpen(false);
      setSelectedDevice(null);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to reset device schedules.'));
    },
  });

  const resetForm = () => {
    setFormData({
      macAddress: '',
      displayName: '',
      fwVersion: '1.0.0',
      amcExpiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      rechargeExpiry: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      isActive: true,
      simCardNumber: '',
      networkProvider: '',
      planExpiry: '',
      relayBoards: 0,
    });
    setSelectedDevice(null);
  };

  const handleOpenEdit = (dev: AdminDeviceSummary) => {
    setSelectedDevice(dev);
    setFormData({
      macAddress: dev.macAddress || '',
      displayName: dev.displayName || '',
      fwVersion: dev.fwVersion || '1.0.0',
      amcExpiry: dev.amcExpiry ? dev.amcExpiry.split('T')[0] : '',
      rechargeExpiry: dev.rechargeExpiry ? dev.rechargeExpiry.split('T')[0] : '',
      isActive: dev.isActive ?? dev.active ?? true,
      simCardNumber: dev.simCardNumber || '',
      networkProvider: dev.networkProvider || '',
      planExpiry: dev.planExpiry ? dev.planExpiry.split('T')[0] : '',
      relayBoards: dev.relayBoards ?? 0,
    });
    setIsEditOpen(true);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.macAddress.trim() || !formData.displayName.trim()) {
      toast.error('Please enter MAC Address and Device Name');
      return;
    }
    registerMutation.mutate(formData);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDevice) return;
    const devId = selectedDevice.id ?? selectedDevice.deviceId ?? selectedDevice.espId;
    if (!devId) return;

    updateMutation.mutate({
      id: devId,
      payload: formData,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Primary Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Cpu className="text-teal-600" size={26} />
            Device Inventory
          </h2>
          <p className="text-xs text-slate-500">
            Hardware provisioning, firmware management, maintenance cycles, and GPIO component mapping.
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
            size="sm"
            onClick={() => {
              resetForm();
              setIsRegisterOpen(true);
            }}
            leftIcon={<Plus size={16} />}
          >
            Register Device
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex rounded-xl bg-slate-100 p-1 w-fit border border-slate-200">
        <button
          onClick={() => {
            setActiveTab('all');
            setPage(0);
            router.replace('/devices');
          }}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
            activeTab === 'all'
              ? 'bg-white text-teal-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          All Devices
        </button>
        <button
          onClick={() => {
            setActiveTab('unassigned');
            setPage(0);
            router.replace('/devices?filter=unassigned');
          }}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
            activeTab === 'unassigned'
              ? 'bg-white text-teal-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Unassigned Devices Pool
        </button>
      </div>

      {/* Devices Table */}
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <>
          <Table
            isLoading={isLoading}
            isEmpty={!isLoading && (!data?.items || data.items.length === 0)}
            emptyMessage={activeTab === 'unassigned' ? 'No unassigned devices currently.' : 'No devices found.'}
          >
            <TableHeader>
              <TableRow>
                <TableHead>Device / MAC</TableHead>
                <TableHead>Firmware</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Maintenance / Expiry</TableHead>
                <TableHead>SIM / Network</TableHead>
                <TableHead>Components</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((dev, index) => {
                const devId = dev.id ?? dev.deviceId ?? dev.espId ?? `dev-${index}`;
                const isActive = dev.isActive ?? dev.active ?? true;
                const isOnline = dev.online ?? dev.isOnline ?? false;

                return (
                  <TableRow key={String(devId)}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 font-bold text-xs border border-cyan-200">
                          <Cpu size={16} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 font-bold text-slate-900">
                            <span>{dev.displayName}</span>
                            <span
                              title={isOnline ? 'Online' : 'Offline'}
                              aria-label={isOnline ? 'Online' : 'Offline'}
                              className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${
                                isOnline
                                  ? 'bg-emerald-500 ring-2 ring-emerald-200'
                                  : 'bg-rose-500 ring-2 ring-rose-200'
                              }`}
                            />
                          </div>
                          <div className="font-mono text-xs text-slate-500">{dev.macAddress || 'No MAC'}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                        v{dev.fwVersion || '1.0.0'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={isActive ? 'success' : 'danger'}>
                        {isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-0.5 text-xs text-slate-600">
                        {dev.amcExpiry && <div>AMC: <span className="font-medium">{formatDate(dev.amcExpiry)}</span></div>}
                        {dev.rechargeExpiry && <div>Recharge: <span className="font-medium">{formatDate(dev.rechargeExpiry)}</span></div>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-0.5 text-xs text-slate-600">
                        {dev.networkProvider && (
                          <div className="flex items-center gap-1 font-semibold text-slate-700">
                            <Signal size={12} className="text-teal-600" />
                            {dev.networkProvider}
                          </div>
                        )}
                        {dev.simCardNumber && <div className="font-mono text-[11px] text-slate-400">{dev.simCardNumber}</div>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push(`/devices/${dev.espId || devId}/components`)}
                          leftIcon={<Sliders size={14} className="text-teal-600" />}
                        >
                          Valves / Sensors
                        </Button>
                        {dev.nodeType !== 'LORAWAN_NODE' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(`/devices/${dev.espId || devId}/nodes`)}
                            leftIcon={<Radio size={14} className="text-cyan-600" />}
                          >
                            LoRa Nodes
                          </Button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setSelectedDevice(dev);
                            setIsResetOpen(true);
                          }}
                          title="Reset Automation Schedules"
                        >
                          <RotateCcw size={15} className="text-amber-500 hover:text-amber-700" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEdit(dev)}
                          title="Edit Device"
                        >
                          <Edit2 size={15} className="text-slate-600 hover:text-teal-600" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setSelectedDevice(dev);
                            setIsDeleteOpen(true);
                          }}
                          title="Delete Device"
                        >
                          <Trash2 size={15} className="text-rose-500 hover:text-rose-700" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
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

      {/* REGISTER DEVICE MODAL */}
      <Modal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        title="Register Hardware Node"
        description="Provision a new ESP controller with MAC and warranty dates."
        maxWidth="lg"
      >
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="MAC Address"
              placeholder="e.g. 24:6F:28:AB:CD:EF"
              value={formData.macAddress}
              onChange={(e) => setFormData({ ...formData, macAddress: e.target.value })}
              required
            />
            <Input
              label="Device Display Name"
              placeholder="e.g. Master Field Node 01"
              value={formData.displayName}
              onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Firmware Version"
              placeholder="1.0.0"
              value={formData.fwVersion}
              onChange={(e) => setFormData({ ...formData, fwVersion: e.target.value })}
              required
            />
            <Input
              label="AMC Expiry Date"
              type="date"
              value={formData.amcExpiry}
              onChange={(e) => setFormData({ ...formData, amcExpiry: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Recharge Expiry Date"
              type="date"
              value={formData.rechargeExpiry}
              onChange={(e) => setFormData({ ...formData, rechargeExpiry: e.target.value })}
              required
            />
            <Input
              label="Network Provider (Optional)"
              placeholder="e.g. Airtel IoT / Jio"
              value={formData.networkProvider || ''}
              onChange={(e) => setFormData({ ...formData, networkProvider: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="SIM Card / ICCID Number (Optional)"
              placeholder="e.g. 8991876543210987654"
              value={formData.simCardNumber || ''}
              onChange={(e) => setFormData({ ...formData, simCardNumber: e.target.value })}
            />
            <div className="w-full space-y-1.5">
              <label
                htmlFor="reg_relay_boards"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Relay Boards (Optional)
              </label>
              <select
                id="reg_relay_boards"
                value={formData.relayBoards ?? 0}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    relayBoards: Number(e.target.value),
                  })
                }
                className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              >
                {[0, 1, 2, 3, 4, 5, 6, 7].map((count) => (
                  <option key={count} value={count}>
                    {count === 0
                      ? '0 (None)'
                      : `${count} ${count === 1 ? 'Board' : 'Boards'} (${count * 10} Local Valves)`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="reg_active"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <label htmlFor="reg_active" className="text-xs font-semibold text-slate-700">
              Hardware Active & Enabled
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsRegisterOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={registerMutation.isPending}>
              Register Device
            </Button>
          </div>
        </form>
      </Modal>

      {/* EDIT DEVICE MODAL */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Update Hardware Parameters"
        description="Modify device configuration and expiry dates."
        maxWidth="lg"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="MAC Address"
              value={formData.macAddress}
              onChange={(e) => setFormData({ ...formData, macAddress: e.target.value })}
              required
            />
            <Input
              label="Display Name"
              value={formData.displayName}
              onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Firmware Version"
              value={formData.fwVersion}
              onChange={(e) => setFormData({ ...formData, fwVersion: e.target.value })}
              required
            />
            <Input
              label="AMC Expiry Date"
              type="date"
              value={formData.amcExpiry}
              onChange={(e) => setFormData({ ...formData, amcExpiry: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Recharge Expiry Date"
              type="date"
              value={formData.rechargeExpiry}
              onChange={(e) => setFormData({ ...formData, rechargeExpiry: e.target.value })}
              required
            />
            <Input
              label="Network Provider"
              value={formData.networkProvider || ''}
              onChange={(e) => setFormData({ ...formData, networkProvider: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="SIM Card Number"
              value={formData.simCardNumber || ''}
              onChange={(e) => setFormData({ ...formData, simCardNumber: e.target.value })}
            />
            <div className="w-full space-y-1.5">
              <label
                htmlFor="edit_relay_boards"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Relay Boards (Optional)
              </label>
              <select
                id="edit_relay_boards"
                value={formData.relayBoards ?? 0}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    relayBoards: Number(e.target.value),
                  })
                }
                className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              >
                {[0, 1, 2, 3, 4, 5, 6, 7].map((count) => (
                  <option key={count} value={count}>
                    {count === 0
                      ? '0 (None)'
                      : `${count} ${count === 1 ? 'Board' : 'Boards'} (${count * 10} Local Valves)`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="edit_dev_active"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <label htmlFor="edit_dev_active" className="text-xs font-semibold text-slate-700">
              Hardware Active
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={updateMutation.isPending}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* RESET SCHEDULES CONFIRMATION */}
      <ConfirmDialog
        isOpen={isResetOpen}
        onClose={() => setIsResetOpen(false)}
        onConfirm={() => {
          if (!selectedDevice) return;
          const espId = selectedDevice.espId || String(selectedDevice.deviceId || selectedDevice.id);
          if (espId) resetMutation.mutate(espId);
        }}
        isLoading={resetMutation.isPending}
        variant="primary"
        title="Reset Device Automation Schedules"
        message={`Are you sure you want to wipe and reset all automated irrigation schedules on "${selectedDevice?.displayName}"?`}
        confirmText="Reset Schedules"
      />

      {/* DELETE DEVICE CONFIRMATION */}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={() => {
          if (!selectedDevice) return;
          const devId = selectedDevice.id ?? selectedDevice.deviceId ?? selectedDevice.espId;
          if (devId) deleteMutation.mutate(devId);
        }}
        isLoading={deleteMutation.isPending}
        title="Delete Hardware Device"
        message={`Are you sure you want to permanently delete "${selectedDevice?.displayName} (${selectedDevice?.macAddress})"?`}
        confirmText="Delete Device"
      />
    </div>
  );
}
