'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { deviceService } from '@/services/device.service';
import {
  AdminDeviceComponent,
  AdminDeviceComponentRequest,
  AdminComponentType,
  ComponentInterfaceType,
  MotorInterlockRequest,
} from '@/types/device.types';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { ErrorState } from '@/components/common/error-state';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';
import {
  ArrowLeft,
  Sliders,
  Plus,
  Edit2,
  Trash2,
  Activity,
  Gauge,
  Zap,
  MapPin,
  RefreshCw,
  GitMerge,
} from 'lucide-react';

export default function DeviceComponentsPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const espId = params.id as string;

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isInterlockOpen, setIsInterlockOpen] = useState(false);
  const [selectedComponent, setSelectedComponent] = useState<AdminDeviceComponent | null>(null);
  const [interlockMotor, setInterlockMotor] = useState<AdminDeviceComponent | null>(null);
  const [interlockValveIds, setInterlockValveIds] = useState<number[]>([]);
  const [onDelaySecs, setOnDelaySecs] = useState<number>(5);
  const [offLeadSecs, setOffLeadSecs] = useState<number>(5);

  const [formData, setFormData] = useState<AdminDeviceComponentRequest>({
    type: 'VALVE',
    gpioPin: 1,
    name: '',
    installedArea: '',
    interfaceType: undefined,
    active: true,
  });

  // Query Components for this device
  const { data: components, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['admin-device-components', espId],
    queryFn: () => deviceService.getDeviceComponents(espId),
    enabled: Boolean(espId),
  });

  // Add Component Mutation
  const addMutation = useMutation({
    mutationFn: (payload: AdminDeviceComponentRequest) => deviceService.addComponent(espId, payload),
    onSuccess: () => {
      toast.success('Component added successfully!');
      setIsAddOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['admin-device-components', espId] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to add component.'));
    },
  });

  // Update Component Mutation
  const updateMutation = useMutation({
    mutationFn: ({ compId, payload }: { compId: string | number; payload: AdminDeviceComponentRequest }) =>
      deviceService.updateComponent(espId, compId, payload),
    onSuccess: () => {
      toast.success('Component updated successfully!');
      setIsEditOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['admin-device-components', espId] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to update component.'));
    },
  });

  // Delete Component Mutation
  const deleteMutation = useMutation({
    mutationFn: (compId: string | number) => deviceService.deleteComponent(espId, compId),
    onSuccess: () => {
      toast.success('Component deleted successfully!');
      setIsDeleteOpen(false);
      setSelectedComponent(null);
      queryClient.invalidateQueries({ queryKey: ['admin-device-components', espId] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to delete component.'));
    },
  });

  const resetForm = () => {
    setFormData({
      type: 'VALVE',
      gpioPin: 1,
      name: '',
      installedArea: '',
      interfaceType: undefined,
      active: true,
    });
    setSelectedComponent(null);
  };

  const handleOpenEdit = (comp: AdminDeviceComponent) => {
    setSelectedComponent(comp);
    setFormData({
      type: comp.type || 'VALVE',
      gpioPin: comp.gpioPin,
      name: comp.name || '',
      installedArea: comp.installedArea || '',
      interfaceType: comp.interfaceType,
      active: comp.active ?? comp.isActive ?? true,
    });
    setIsEditOpen(true);
  };

  const selectedMotorId = interlockMotor
    ? Number(interlockMotor.componentId ?? interlockMotor.compId ?? interlockMotor.id)
    : null;

  const { data: motorSettings, isLoading: isLoadingMotorSettings } = useQuery({
    queryKey: ['admin-motor-settings', selectedMotorId],
    queryFn: () => deviceService.getMotorSettings(selectedMotorId!),
    enabled: isInterlockOpen && Boolean(selectedMotorId),
  });

  React.useEffect(() => {
    if (motorSettings && isInterlockOpen) {
      setInterlockValveIds(motorSettings.linkedValveIds ?? []);
      setOnDelaySecs(motorSettings.onDelaySecs ?? 5);
      setOffLeadSecs(motorSettings.offLeadSecs ?? 5);
    }
  }, [motorSettings, isInterlockOpen]);

  const interlockMutation = useMutation({
    mutationFn: (payload: MotorInterlockRequest) => deviceService.updateMotorInterlock(payload),
    onSuccess: (msg) => {
      toast.success(msg || 'Motor interlock settings updated!');
      setIsInterlockOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin-motor-settings', selectedMotorId] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to update motor interlock settings.'));
    },
  });

  const handleOpenInterlock = (comp: AdminDeviceComponent) => {
    setInterlockMotor(comp);
    setInterlockValveIds([]);
    setOnDelaySecs(5);
    setOffLeadSecs(5);
    setIsInterlockOpen(true);
  };

  const handleInterlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMotorId) return;
    if (interlockValveIds.length === 0 || interlockValveIds.length > 16) {
      toast.error('Please select between 1 and 16 valves to interlock.');
      return;
    }
    interlockMutation.mutate({
      motorId: selectedMotorId,
      valveIds: interlockValveIds,
      onDelaySecs,
      offLeadSecs,
    });
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || formData.gpioPin === undefined) {
      toast.error('Please enter Component Name and GPIO Pin.');
      return;
    }
    addMutation.mutate(formData);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComponent) return;
    const compId =
      selectedComponent.id ??
      selectedComponent.compId ??
      selectedComponent.componentId ??
      selectedComponent.gpioPin;
    if (compId === undefined) return;

    updateMutation.mutate({
      compId,
      payload: formData,
    });
  };

  const getComponentIcon = (type: AdminComponentType) => {
    switch (type) {
      case 'VALVE':
        return <Activity className="text-teal-600" size={16} />;
      case 'SENSOR':
        return <Gauge className="text-blue-600" size={16} />;
      case 'MOTOR':
        return <Zap className="text-amber-600" size={16} />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Back Button & Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={() => {
              if (window.history.length > 1) {
                router.back();
              } else {
                router.push('/devices');
              }
            }}
            title="Go Back"
          >
            <ArrowLeft size={18} />
          </Button>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <Sliders className="text-teal-600" size={26} />
              GPIO Components ({espId})
            </h2>
            <p className="text-xs text-slate-500">
              Configure actuator relays, ultrasonic level sensors, and motor switches for this node.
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
              resetForm();
              setIsAddOpen(true);
            }}
            leftIcon={<Plus size={16} />}
          >
            Add Component
          </Button>
        </div>
      </div>

      {/* Components Table */}
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <Table
          isLoading={isLoading}
          isEmpty={!isLoading && (!components || components.length === 0)}
          emptyMessage="No components mapped to this ESP hardware controller."
        >
          <TableHeader>
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead>Component Name</TableHead>
              <TableHead>GPIO / Channel</TableHead>
              <TableHead>Interface</TableHead>
              <TableHead>Live State</TableHead>
              <TableHead>Installed Area</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {components?.map((comp, index) => {
              const compId =
                comp.id ??
                comp.compId ??
                comp.componentId ??
                (comp.gpioPin !== undefined ? `gpio-${comp.gpioPin}` : `comp-${index}`);
              const isCompActive = comp.active ?? comp.isActive ?? true;
              const liveState = (comp.currentState || 'UNKNOWN').toUpperCase();

              return (
                <TableRow key={String(compId)}>
                  <TableCell>
                    <div className="flex items-center gap-2 font-bold text-xs">
                      {getComponentIcon(comp.type)}
                      <Badge
                        variant={
                          comp.type === 'VALVE' ? 'primary' : comp.type === 'SENSOR' ? 'info' : 'warning'
                        }
                        size="sm"
                      >
                        {comp.type}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-bold text-slate-900">{comp.name}</div>
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-md">
                      Pin {comp.gpioPin}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={comp.interfaceType === 'LORAWAN' ? 'info' : 'neutral'}
                      size="sm"
                    >
                      {comp.interfaceType || 'LOCAL_GPIO'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        liveState === 'ON'
                          ? 'success'
                          : liveState === 'STALE'
                          ? 'warning'
                          : 'neutral'
                      }
                      size="sm"
                    >
                      {liveState}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 text-xs text-slate-600">
                      <MapPin size={12} className="text-slate-400" />
                      {comp.installedArea || 'Main Header'}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={isCompActive ? 'success' : 'danger'}>
                      {isCompActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {comp.type === 'MOTOR' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenInterlock(comp)}
                          leftIcon={<GitMerge size={13} className="text-amber-600" />}
                          title="Configure Valve Interlock"
                        >
                          Interlock
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenEdit(comp)}
                        title="Edit Component"
                      >
                        <Edit2 size={15} className="text-slate-600 hover:text-teal-600" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setSelectedComponent(comp);
                          setIsDeleteOpen(true);
                        }}
                        title="Delete Component"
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
      )}

      {/* ADD COMPONENT MODAL */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Add Hardware Component"
        description="Map a valve relay, tank sensor, or motor to an ESP GPIO pin."
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                Component Type <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as AdminComponentType })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              >
                <option value="VALVE">VALVE (Solenoid / Motorized Actuator)</option>
                <option value="SENSOR">SENSOR (Ultrasonic Tank / Flow Meter)</option>
                <option value="MOTOR">MOTOR (Borewell / Booster Pump)</option>
              </select>
            </div>

            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                Interface Type (Optional)
              </label>
              <select
                value={formData.interfaceType ?? ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    interfaceType: e.target.value
                      ? (e.target.value as ComponentInterfaceType)
                      : undefined,
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              >
                <option value="">Auto (Default by Device)</option>
                <option value="LOCAL_GPIO">LOCAL_GPIO (Master / Standalone)</option>
                <option value="LORAWAN">LORAWAN (Remote LoRa Node)</option>
              </select>
            </div>
          </div>

          <Input
            label="Component Display Name"
            placeholder="e.g. Tank 1 Inlet Valve (V1)"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />

          <div className="space-y-1">
            <Input
              label="GPIO / Channel Pin Number"
              type="number"
              min={0}
              max={255}
              placeholder="e.g. 1 (or 0 for Master Motor, 101/102 for Sensor)"
              value={formData.gpioPin}
              onChange={(e) => setFormData({ ...formData, gpioPin: Number(e.target.value) })}
              required
            />
            <p className="text-[11px] text-slate-500">
              Master: Motor pin 0, Valves 1–70, Sensor pin 101. LoRa Node: Outputs 1–32, Sensors 101–102.
            </p>
          </div>

          <Input
            label="Installation Area / Sector"
            placeholder="e.g. Sector 2 Field / Tank Farm A"
            value={formData.installedArea}
            onChange={(e) => setFormData({ ...formData, installedArea: e.target.value })}
            leftIcon={<MapPin size={16} />}
            required
          />

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="add_comp_active"
              checked={formData.active}
              onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <label htmlFor="add_comp_active" className="text-xs font-semibold text-slate-700">
              Component Active & Enabled
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={addMutation.isPending}>
              Add Component
            </Button>
          </div>
        </form>
      </Modal>

      {/* EDIT COMPONENT MODAL */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Hardware Component"
        description="Modify component settings or GPIO assignment."
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                Component Type
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as AdminComponentType })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              >
                <option value="VALVE">VALVE (Solenoid / Actuator)</option>
                <option value="SENSOR">SENSOR (Ultrasonic Tank / Flow)</option>
                <option value="MOTOR">MOTOR (Borewell / Booster Pump)</option>
              </select>
            </div>

            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                Interface Type (Optional)
              </label>
              <select
                value={formData.interfaceType ?? ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    interfaceType: e.target.value
                      ? (e.target.value as ComponentInterfaceType)
                      : undefined,
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              >
                <option value="">Auto (Default by Device)</option>
                <option value="LOCAL_GPIO">LOCAL_GPIO (Master / Standalone)</option>
                <option value="LORAWAN">LORAWAN (Remote LoRa Node)</option>
              </select>
            </div>
          </div>

          <Input
            label="Component Display Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />

          <div className="space-y-1">
            <Input
              label="GPIO / Channel Pin Number"
              type="number"
              min={0}
              max={255}
              value={formData.gpioPin}
              onChange={(e) => setFormData({ ...formData, gpioPin: Number(e.target.value) })}
              required
            />
            <p className="text-[11px] text-slate-500">
              Master: Motor pin 0, Valves 1–70, Sensor pin 101. LoRa Node: Outputs 1–32, Sensors 101–102.
            </p>
          </div>

          <Input
            label="Installation Area"
            value={formData.installedArea}
            onChange={(e) => setFormData({ ...formData, installedArea: e.target.value })}
            required
          />

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="edit_comp_active"
              checked={formData.active}
              onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <label htmlFor="edit_comp_active" className="text-xs font-semibold text-slate-700">
              Component Active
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

      {/* MOTOR VALVE INTERLOCK MODAL */}
      <Modal
        isOpen={isInterlockOpen}
        onClose={() => setIsInterlockOpen(false)}
        title="Motor Valve Interlock Sequencing"
        description={`Configure hydraulic safety interlock for ${interlockMotor?.name || 'Motor'}.`}
        maxWidth="lg"
      >
        <form onSubmit={handleInterlockSubmit} className="space-y-4">
          {isLoadingMotorSettings ? (
            <div className="py-6 text-center text-sm text-slate-500">
              Loading current motor automation settings...
            </div>
          ) : (
            <>
              {motorSettings && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Active Mode:{' '}
                    <span className="font-bold text-slate-900">{motorSettings.mode || 'NONE'}</span>
                  </span>
                  {motorSettings.syncStatus && (
                    <Badge
                      variant={motorSettings.syncStatus === 'SYNCED' ? 'success' : 'warning'}
                      size="sm"
                    >
                      {motorSettings.syncStatus}
                    </Badge>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Linked Valves (1–16) <span className="text-rose-500">*</span>
                </label>
                <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {components?.filter((c) => c.type === 'VALVE').length ? (
                    components
                      .filter((c) => c.type === 'VALVE')
                      .map((valve) => {
                        const vId = Number(valve.componentId ?? valve.compId ?? valve.id);
                        const checked = interlockValveIds.includes(vId);
                        return (
                          <label
                            key={vId}
                            className="flex items-center justify-between px-3 py-2 text-sm hover:bg-slate-50 cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setInterlockValveIds((prev) =>
                                    checked ? prev.filter((id) => id !== vId) : [...prev, vId]
                                  )
                                }
                                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                              />
                              <span className="font-medium text-slate-800">{valve.name}</span>
                            </div>
                            <span className="font-mono text-xs text-slate-400">
                              Pin {valve.gpioPin} · ID {vId}
                            </span>
                          </label>
                        );
                      })
                  ) : (
                    <div className="p-4 text-center text-xs text-slate-500">
                      No valves configured on this device.
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="ON Delay (Seconds, 0–600)"
                  type="number"
                  min={0}
                  max={600}
                  value={onDelaySecs}
                  onChange={(e) => setOnDelaySecs(Number(e.target.value))}
                  required
                />
                <Input
                  label="OFF Lead Time (Seconds, 0–15)"
                  type="number"
                  min={0}
                  max={15}
                  value={offLeadSecs}
                  onChange={(e) => setOffLeadSecs(Number(e.target.value))}
                  required
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsInterlockOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={interlockMutation.isPending}>
              Save Interlock
            </Button>
          </div>
        </form>
      </Modal>

      {/* DELETE COMPONENT CONFIRMATION */}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={() => {
          if (!selectedComponent) return;
          const compId =
            selectedComponent.id ??
            selectedComponent.compId ??
            selectedComponent.componentId ??
            selectedComponent.gpioPin;
          if (compId !== undefined) deleteMutation.mutate(compId);
        }}
        isLoading={deleteMutation.isPending}
        title="Delete Hardware Component"
        message={`Are you sure you want to delete component "${selectedComponent?.name}" (GPIO ${selectedComponent?.gpioPin})?`}
        confirmText="Delete Component"
      />
    </div>
  );
}
