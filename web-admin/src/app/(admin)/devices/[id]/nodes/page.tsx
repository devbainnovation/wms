'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { deviceService } from '@/services/device.service';
import { AdminDeviceSummary, ChildNodeRequest } from '@/types/device.types';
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
  Radio,
  Plus,
  Edit2,
  Trash2,
  Sliders,
  RefreshCw,
  Battery,
  Signal,
} from 'lucide-react';

interface ChildNodeFormState {
  espId: string;
  displayName: string;
  loraDevEui: string;
  loraShortAddress: string;
  loraFrequencyMhz: string;
  fwVersion: string;
}

const DEFAULT_FORM: ChildNodeFormState = {
  espId: '',
  displayName: '',
  loraDevEui: '',
  loraShortAddress: '',
  loraFrequencyMhz: '865.00',
  fwVersion: '1.0.0',
};

export default function MasterChildNodesPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const masterEspId = params.id as string;

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedNode, setSelectedNode] = useState<AdminDeviceSummary | null>(null);
  const [formData, setFormData] = useState<ChildNodeFormState>(DEFAULT_FORM);

  const {
    data: nodes,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['admin-device-nodes', masterEspId],
    queryFn: () => deviceService.getChildNodes(masterEspId),
    enabled: Boolean(masterEspId),
  });

  const resetForm = () => {
    setFormData(DEFAULT_FORM);
    setSelectedNode(null);
  };

  const buildPayload = (includeOptionalIds: boolean): ChildNodeRequest => {
    const freq = Number(formData.loraFrequencyMhz);
    const payload: ChildNodeRequest = {
      displayName: formData.displayName.trim(),
      loraShortAddress: formData.loraShortAddress.trim(),
    };

    if (formData.loraDevEui.trim()) {
      payload.loraDevEui = formData.loraDevEui.trim();
    }
    if (!Number.isNaN(freq) && formData.loraFrequencyMhz.trim() !== '') {
      payload.loraFrequencyMhz = freq;
    }
    if (includeOptionalIds && formData.espId.trim()) {
      payload.espId = formData.espId.trim();
    }
    if (formData.fwVersion.trim()) {
      payload.fwVersion = formData.fwVersion.trim();
    }

    return payload;
  };

  const registerMutation = useMutation({
    mutationFn: (payload: ChildNodeRequest) => deviceService.registerChildNode(masterEspId, payload),
    onSuccess: () => {
      toast.success('Child LoRa node paired successfully!');
      setIsAddOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['admin-device-nodes', masterEspId] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to pair child LoRa node.'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ nodeEspId, payload }: { nodeEspId: string; payload: ChildNodeRequest }) =>
      deviceService.updateChildNode(masterEspId, nodeEspId, payload),
    onSuccess: () => {
      toast.success('Child LoRa node updated successfully!');
      setIsEditOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['admin-device-nodes', masterEspId] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to update child LoRa node.'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (nodeEspId: string) => deviceService.deleteChildNode(masterEspId, nodeEspId),
    onSuccess: () => {
      toast.success('Child LoRa node deleted successfully!');
      setIsDeleteOpen(false);
      setSelectedNode(null);
      queryClient.invalidateQueries({ queryKey: ['admin-device-nodes', masterEspId] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to delete child LoRa node.'));
    },
  });

  const handleOpenEdit = (node: AdminDeviceSummary) => {
    setSelectedNode(node);
    setFormData({
      espId: node.espId || '',
      displayName: node.displayName || '',
      loraDevEui: node.loraDevEui || '',
      loraShortAddress: node.loraShortAddress || '',
      loraFrequencyMhz:
        node.loraFrequencyMhz !== null && node.loraFrequencyMhz !== undefined
          ? String(node.loraFrequencyMhz)
          : '865.00',
      fwVersion: node.fwVersion || '1.0.0',
    });
    setIsEditOpen(true);
  };

  const validateRequiredFields = () => {
    if (!formData.displayName.trim() || !formData.loraShortAddress.trim()) {
      toast.error('Please enter Display Name and LoRa Short Address (e.g. 0x01).');
      return false;
    }
    return true;
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateRequiredFields()) return;
    registerMutation.mutate(buildPayload(true));
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNode || !validateRequiredFields()) return;
    const nodeEspId = selectedNode.espId || String(selectedNode.deviceId ?? selectedNode.id);
    if (!nodeEspId) return;
    updateMutation.mutate({ nodeEspId, payload: buildPayload(false) });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <button
            onClick={() => router.push('/devices')}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-700 transition-colors"
          >
            <ArrowLeft size={14} />
            Back to Devices
          </button>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Radio className="text-cyan-600" size={26} />
            LoRa Child Nodes
          </h2>
          <p className="text-xs text-slate-500">
            Master Gateway: <span className="font-mono font-semibold text-slate-700">{masterEspId}</span>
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
              setIsAddOpen(true);
            }}
            leftIcon={<Plus size={16} />}
          >
            Pair LoRa Node
          </Button>
        </div>
      </div>

      {/* Nodes Table */}
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <Table
          isLoading={isLoading}
          isEmpty={!isLoading && (!nodes || nodes.length === 0)}
          emptyMessage="No child LoRa nodes paired under this Master Gateway yet."
        >
          <TableHeader>
            <TableRow>
              <TableHead>Node / ESP ID</TableHead>
              <TableHead>LoRa Addressing</TableHead>
              <TableHead>Link & Battery</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Components</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {nodes?.map((node, index) => {
              const nodeEspId = node.espId || String(node.deviceId ?? node.id ?? `node-${index}`);
              const isActive = node.isActive ?? node.active ?? true;
              const isOnline = node.online ?? node.isOnline ?? false;

              return (
                <TableRow key={nodeEspId}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 border border-cyan-200">
                        <Radio size={16} />
                      </div>
                      <div>
                        <div className="font-bold text-slate-900">{node.displayName}</div>
                        <div className="font-mono text-xs text-slate-500">{nodeEspId}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-0.5 text-xs">
                      <div className="font-mono text-slate-700">
                        DevEUI: <span className="font-semibold">{node.loraDevEui || '—'}</span>
                      </div>
                      <div className="text-slate-500">
                        Addr:{' '}
                        <span className="font-mono font-semibold text-slate-700">
                          {node.loraShortAddress || '—'}
                        </span>
                        {node.loraFrequencyMhz ? ` · ${node.loraFrequencyMhz} MHz` : ''}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Signal size={12} className="text-teal-600" />
                        <span>
                          RSSI: {node.signalRssi ?? '—'} dBm | SNR: {node.signalSnr ?? '—'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Battery size={12} className="text-emerald-600" />
                        <span>
                          {node.batteryPercentage !== null && node.batteryPercentage !== undefined
                            ? `${node.batteryPercentage}%`
                            : '—'}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1 items-start">
                      <Badge variant={isOnline ? 'success' : 'neutral'}>
                        {isOnline ? 'Online' : 'Offline'}
                      </Badge>
                      <Badge variant={isActive ? 'success' : 'danger'}>
                        {isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push(`/devices/${nodeEspId}/components`)}
                      leftIcon={<Sliders size={14} className="text-teal-600" />}
                    >
                      Components{typeof node.componentCount === 'number' ? ` (${node.componentCount})` : ''}
                    </Button>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenEdit(node)}
                        title="Edit Child Node"
                      >
                        <Edit2 size={15} className="text-slate-600 hover:text-teal-600" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setSelectedNode(node);
                          setIsDeleteOpen(true);
                        }}
                        title="Delete Child Node"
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

      {/* PAIR / REGISTER CHILD LORA NODE MODAL */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Pair Child LoRa Node"
        description={`Register a remote LoRa node under Master Gateway ${masterEspId}.`}
        maxWidth="lg"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Display Name"
              placeholder="e.g. Hilltop Tank 1"
              value={formData.displayName}
              onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
              required
            />
            <Input
              label="Node ESP ID (Optional)"
              placeholder="Auto-generated if empty (LORA-...)"
              value={formData.espId}
              onChange={(e) => setFormData({ ...formData, espId: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="LoRa DevEUI (Optional)"
              placeholder="e.g. 70B3D57ED0064F12"
              value={formData.loraDevEui}
              onChange={(e) => setFormData({ ...formData, loraDevEui: e.target.value })}
            />
            <Input
              label="LoRa Short Address (0x01–0x08)"
              placeholder="e.g. 0x01"
              value={formData.loraShortAddress}
              onChange={(e) => setFormData({ ...formData, loraShortAddress: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="LoRa Frequency (MHz)"
              type="number"
              step="0.01"
              placeholder="865.00"
              value={formData.loraFrequencyMhz}
              onChange={(e) => setFormData({ ...formData, loraFrequencyMhz: e.target.value })}
            />
            <Input
              label="Firmware Version (Optional)"
              placeholder="1.0.0"
              value={formData.fwVersion}
              onChange={(e) => setFormData({ ...formData, fwVersion: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={registerMutation.isPending}>
              Pair Node
            </Button>
          </div>
        </form>
      </Modal>

      {/* EDIT CHILD LORA NODE MODAL */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Update Child LoRa Node"
        description={`Modify LoRa radio parameters for ${selectedNode?.displayName || 'child node'}.`}
        maxWidth="lg"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <Input
            label="Display Name"
            value={formData.displayName}
            onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="LoRa DevEUI (Optional)"
              placeholder="e.g. 70B3D57ED0064F12"
              value={formData.loraDevEui}
              onChange={(e) => setFormData({ ...formData, loraDevEui: e.target.value })}
            />
            <Input
              label="LoRa Short Address (0x01–0x08)"
              value={formData.loraShortAddress}
              onChange={(e) => setFormData({ ...formData, loraShortAddress: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="LoRa Frequency (MHz)"
              type="number"
              step="0.01"
              value={formData.loraFrequencyMhz}
              onChange={(e) => setFormData({ ...formData, loraFrequencyMhz: e.target.value })}
            />
            <Input
              label="Firmware Version (Optional)"
              value={formData.fwVersion}
              onChange={(e) => setFormData({ ...formData, fwVersion: e.target.value })}
            />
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

      {/* DELETE CHILD LORA NODE CONFIRMATION */}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={() => {
          if (!selectedNode) return;
          const nodeEspId = selectedNode.espId || String(selectedNode.deviceId ?? selectedNode.id);
          if (nodeEspId) deleteMutation.mutate(nodeEspId);
        }}
        isLoading={deleteMutation.isPending}
        title="Delete Child LoRa Node"
        message={`Are you sure you want to unpair and delete "${selectedNode?.displayName}" (${selectedNode?.espId || ''}) and all its components/schedules?`}
        confirmText="Delete Node"
      />
    </div>
  );
}
