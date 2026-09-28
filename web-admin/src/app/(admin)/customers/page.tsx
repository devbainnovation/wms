'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customerService, formatCustomerAddress } from '@/services/customer.service';
import { AdminCustomerSummary, CreateCustomerRequest, UpdateCustomerRequest } from '@/types/customer.types';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { ErrorState } from '@/components/common/error-state';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';
import {
  Users,
  UserPlus,
  Search,
  Cpu,
  Edit2,
  Trash2,
  Phone,
  Mail,
  User,
  MapPin,
  RefreshCw,
  Building2,
  Home,
} from 'lucide-react';

export default function CustomersPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  // Dialog States
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<AdminCustomerSummary | null>(null);

  // Form states with full structured address
  const [formData, setFormData] = useState<CreateCustomerRequest>({
    fullName: '',
    phoneNumber: '',
    email: '',
    village: '',
    addressLine1: '',
    addressLine2: '',
    taluka: '',
    district: '',
    state: '',
    pincode: '',
    username: '',
    password: '',
    active: true,
  });

  // Query Customers
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['admin-customers', page, search],
    queryFn: () => customerService.getCustomers(page, 10, search),
  });

  // Create Customer Mutation
  const createMutation = useMutation({
    mutationFn: (payload: CreateCustomerRequest) => customerService.createCustomer(payload),
    onSuccess: () => {
      toast.success('Customer registered successfully!');
      setIsCreateOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-summary'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to create customer.'));
    },
  });

  // Update Customer Mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string | number; payload: UpdateCustomerRequest }) =>
      customerService.updateCustomer(id, payload),
    onSuccess: () => {
      toast.success('Customer updated successfully!');
      setIsEditOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to update customer.'));
    },
  });

  // Delete Customer Mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string | number) => customerService.deleteCustomer(id),
    onSuccess: () => {
      toast.success('Customer deleted successfully!');
      setIsDeleteOpen(false);
      setSelectedCustomer(null);
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-summary'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to delete customer.'));
    },
  });

  const resetForm = () => {
    setFormData({
      fullName: '',
      phoneNumber: '',
      email: '',
      village: '',
      addressLine1: '',
      addressLine2: '',
      taluka: '',
      district: '',
      state: '',
      pincode: '',
      username: '',
      password: '',
      active: true,
    });
    setSelectedCustomer(null);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    setSearch(searchInput);
  };

  const handleOpenEdit = (customer: AdminCustomerSummary) => {
    setSelectedCustomer(customer);
    setFormData({
      fullName: customer.fullName || customer.name || '',
      phoneNumber: customer.phoneNumber || customer.mobile || '',
      email: customer.email || '',
      village: customer.village || '',
      addressLine1: customer.addressLine1 || customer.address || '',
      addressLine2: customer.addressLine2 || '',
      taluka: customer.taluka || '',
      district: customer.district || '',
      state: customer.state || '',
      pincode: customer.pincode || '',
      username: customer.username || '',
      active: customer.active ?? customer.isActive ?? true,
    });
    setIsEditOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim() || !formData.phoneNumber.trim() || !formData.village.trim() || !formData.district.trim()) {
      toast.error('Please fill in Full Name, Mobile, Village, and District.');
      return;
    }
    createMutation.mutate(formData);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    const customerId = selectedCustomer.id ?? selectedCustomer.userId ?? selectedCustomer.customerId;
    if (!customerId) return;

    updateMutation.mutate({
      id: customerId,
      payload: {
        fullName: formData.fullName,
        phoneNumber: formData.phoneNumber,
        email: formData.email,
        village: formData.village,
        addressLine1: formData.addressLine1,
        addressLine2: formData.addressLine2,
        taluka: formData.taluka,
        district: formData.district,
        state: formData.state,
        pincode: formData.pincode,
        active: formData.active,
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Users className="text-teal-600" size={26} />
            Customer Management
          </h2>
          <p className="text-xs text-slate-500">
            View customer profiles, residential/farm installation addresses, and allocate telemetry devices.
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
              setIsCreateOpen(true);
            }}
            leftIcon={<UserPlus size={16} />}
          >
            New Customer
          </Button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <form onSubmit={handleSearchSubmit} className="flex gap-2 max-w-md">
        <Input
          placeholder="Search by name, village or mobile..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          leftIcon={<Search size={16} />}
        />
        <Button type="submit" variant="secondary" size="md">
          Search
        </Button>
        {search && (
          <Button
            type="button"
            variant="ghost"
            size="md"
            onClick={() => {
              setSearch('');
              setSearchInput('');
              setPage(0);
            }}
          >
            Clear
          </Button>
        )}
      </form>

      {/* Customers Data Table */}
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <>
          <Table isLoading={isLoading} isEmpty={!isLoading && (!data?.items || data.items.length === 0)}>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[180px]">Customer</TableHead>
                <TableHead className="min-w-[160px]">Contact Info</TableHead>
                <TableHead className="min-w-[260px]">Address</TableHead>
                <TableHead className="min-w-[100px]">Status</TableHead>
                <TableHead className="min-w-[160px]">Hardware</TableHead>
                <TableHead className="text-right min-w-[100px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((cust, index) => {
                const customerId = cust.id ?? cust.userId ?? cust.customerId ?? `cust-${index}`;
                const isActive = cust.active ?? cust.isActive ?? true;
                const displayName = cust.fullName || cust.name || 'Unnamed Customer';
                const formattedAddress = cust.formattedAddress || formatCustomerAddress(cust);

                return (
                  <TableRow key={String(customerId)}>
                    {/* Customer Name & Avatar */}
                    <TableCell className="min-w-[180px]">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-teal-500 to-cyan-400 text-white font-bold text-xs shadow-md shadow-teal-500/20">
                          {displayName ? displayName.slice(0, 2).toUpperCase() : 'CU'}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{displayName}</div>
                          {cust.username && (
                            <div className="text-[11px] font-mono text-slate-400">@{cust.username}</div>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    {/* Contact Phone & Email */}
                    <TableCell className="min-w-[160px]">
                      <div className="space-y-1 text-xs">
                        {(cust.phoneNumber || cust.mobile) && (
                          <div className="flex items-center gap-1.5 text-slate-700 font-semibold">
                            <Phone size={13} className="text-teal-600 shrink-0" />
                            <span>{cust.phoneNumber || cust.mobile}</span>
                          </div>
                        )}
                        {cust.email && (
                          <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                            <Mail size={12} className="text-slate-400 shrink-0" />
                            <span className="truncate max-w-[160px]">{cust.email}</span>
                          </div>
                        )}
                      </div>
                    </TableCell>

                    {/* Address & Location */}
                    <TableCell className="min-w-[260px] max-w-sm whitespace-normal">
                      <div className="flex items-start gap-2">
                        <MapPin size={14} className="text-rose-500 shrink-0 mt-0.5" />
                        <div className="text-xs text-slate-700 leading-relaxed">
                          <p className="font-medium break-words">{formattedAddress}</p>
                          {(cust.taluka || cust.district || cust.state) && (
                            <p className="text-[10px] text-slate-400 font-medium mt-0.5 break-words">
                              {[cust.taluka, cust.district, cust.state].filter(Boolean).join(' • ')}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    {/* Status Badge */}
                    <TableCell className="min-w-[100px] whitespace-nowrap">
                      <Badge variant={isActive ? 'success' : 'danger'}>
                        {isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>

                    {/* Assigned Devices */}
                    <TableCell className="min-w-[160px] whitespace-nowrap">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/customers/${customerId}/devices`)}
                        leftIcon={<Cpu size={14} className="text-teal-600" />}
                      >
                        Assigned Devices
                      </Button>
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEdit(cust)}
                          title="Edit Customer Details"
                        >
                          <Edit2 size={15} className="text-slate-600 hover:text-teal-600" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setSelectedCustomer(cust);
                            setIsDeleteOpen(true);
                          }}
                          title="Delete Customer"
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

      {/* CREATE CUSTOMER MODAL WITH FULL ADDRESS FIELDS */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Register New Customer"
        description="Fill in consumer contact information and installation address."
        maxWidth="lg"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              placeholder="e.g. Rahul Sharma"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              leftIcon={<User size={16} />}
              required
            />
            <Input
              label="Phone Number"
              placeholder="e.g. 9876543210"
              type="tel"
              value={formData.phoneNumber}
              onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
              leftIcon={<Phone size={16} />}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Email Address"
              placeholder="e.g. rahul@example.com"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              leftIcon={<Mail size={16} />}
            />
            <Input
              label="Village / City"
              placeholder="e.g. Anandpur"
              value={formData.village}
              onChange={(e) => setFormData({ ...formData, village: e.target.value })}
              leftIcon={<Home size={16} />}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Address Line 1"
              placeholder="e.g. Plot No. 45, Farm Sector 3"
              value={formData.addressLine1}
              onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
              leftIcon={<MapPin size={16} />}
              required
            />
            <Input
              label="Address Line 2 (Optional)"
              placeholder="e.g. Near Water Tank"
              value={formData.addressLine2 || ''}
              onChange={(e) => setFormData({ ...formData, addressLine2: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Taluka / Tehsil"
              placeholder="e.g. Haveli"
              value={formData.taluka || ''}
              onChange={(e) => setFormData({ ...formData, taluka: e.target.value })}
            />
            <Input
              label="District"
              placeholder="e.g. Pune"
              value={formData.district}
              onChange={(e) => setFormData({ ...formData, district: e.target.value })}
              required
            />
            <Input
              label="State"
              placeholder="e.g. Maharashtra"
              value={formData.state}
              onChange={(e) => setFormData({ ...formData, state: e.target.value })}
              required
            />
          </div>

          <Input
            label="Pincode / Postal Code"
            placeholder="e.g. 411001"
            value={formData.pincode}
            onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
            required
          />

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="create_active"
              checked={formData.active}
              onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <label htmlFor="create_active" className="text-xs font-semibold text-slate-700">
              Account Active Immediately
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending}>
              Create Customer
            </Button>
          </div>
        </form>
      </Modal>

      {/* EDIT CUSTOMER MODAL */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Update Customer Profile & Address"
        description="Modify customer contact and installation address."
        maxWidth="lg"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              required
            />
            <Input
              label="Phone Number"
              value={formData.phoneNumber}
              onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Email Address"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
            <Input
              label="Village / City"
              value={formData.village}
              onChange={(e) => setFormData({ ...formData, village: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Address Line 1"
              value={formData.addressLine1}
              onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
              required
            />
            <Input
              label="Address Line 2"
              value={formData.addressLine2 || ''}
              onChange={(e) => setFormData({ ...formData, addressLine2: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Taluka"
              value={formData.taluka || ''}
              onChange={(e) => setFormData({ ...formData, taluka: e.target.value })}
            />
            <Input
              label="District"
              value={formData.district}
              onChange={(e) => setFormData({ ...formData, district: e.target.value })}
              required
            />
            <Input
              label="State"
              value={formData.state}
              onChange={(e) => setFormData({ ...formData, state: e.target.value })}
              required
            />
          </div>

          <Input
            label="Pincode"
            value={formData.pincode}
            onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
            required
          />

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="edit_active"
              checked={formData.active}
              onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <label htmlFor="edit_active" className="text-xs font-semibold text-slate-700">
              Account Active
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

      {/* DELETE CONFIRMATION DIALOG */}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={() => {
          if (!selectedCustomer) return;
          const id = selectedCustomer.id ?? selectedCustomer.userId ?? selectedCustomer.customerId;
          if (id) deleteMutation.mutate(id);
        }}
        isLoading={deleteMutation.isPending}
        title="Delete Customer Account"
        message={`Are you sure you want to delete "${selectedCustomer?.fullName || selectedCustomer?.name}"? This action cannot be undone.`}
        confirmText="Delete Account"
      />
    </div>
  );
}
