'use client';

import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { profileService } from '@/services/profile.service';
import { useAuth } from '@/context/auth-context';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';
import {
  UserCircle,
  ShieldCheck,
  KeyRound,
  User,
  Phone,
  Mail,
  Shield,
  Clock,
  CheckCircle2,
} from 'lucide-react';

export default function ProfilePage() {
  const { session, logout } = useAuth();

  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Fetch Full Profile Info
  const { data: profile, isLoading } = useQuery({
    queryKey: ['admin-user-profile'],
    queryFn: () => profileService.getProfile(),
    retry: false,
  });

  // Change Password Mutation
  const passwordMutation = useMutation({
    mutationFn: () =>
      profileService.changePassword({
        currentPassword,
        newPassword,
      }),
    onSuccess: () => {
      toast.success('Password changed successfully! Please log in again.');
      setIsPasswordModalOpen(false);
      resetPasswordForm();
      setTimeout(() => {
        logout();
      }, 1500);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to update password.'));
    },
  });

  const resetPasswordForm = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      toast.error('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    passwordMutation.mutate();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
          <UserCircle className="text-teal-600" size={26} />
          Account & Security
        </h2>
        <p className="text-xs text-slate-500">
          Manage your administrator profile details and authentication credentials.
        </p>
      </div>

      {/* Profile Overview Card */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pb-6 border-b border-slate-100">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-tr from-teal-500 to-cyan-400 text-white font-black text-2xl shadow-lg shadow-teal-500/20">
            {session?.username ? session.username.slice(0, 2).toUpperCase() : 'AD'}
          </div>

          <div className="text-center sm:text-left space-y-1">
            <h3 className="text-xl font-bold text-slate-900">
              {profile?.name || session?.username || 'Administrator'}
            </h3>
            <p className="text-xs text-slate-400 font-mono">@{session?.username || profile?.username}</p>
            <div className="pt-2 flex flex-wrap gap-2 justify-center sm:justify-start">
              <Badge variant="primary" size="md">
                <Shield size={12} className="mr-1 inline" />
                {session?.role || 'SUPER_ADMIN'}
              </Badge>
              <Badge variant="success" size="md">
                <CheckCircle2 size={12} className="mr-1 inline" />
                Active Session
              </Badge>
            </div>
          </div>
        </div>

        {/* Profile Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6">
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="p-2.5 rounded-xl bg-teal-50 text-teal-600">
              <User size={20} />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Username</p>
              <p className="text-sm font-bold text-slate-800">{session?.username || 'admin'}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
              <Phone size={20} />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Mobile Number</p>
              <p className="text-sm font-bold text-slate-800">{session?.mobile || profile?.mobile || 'Configured via API'}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600">
              <ShieldCheck size={20} />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Assigned Role</p>
              <p className="text-sm font-bold text-slate-800">{session?.role || 'Administrator'}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
              <Clock size={20} />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Session ID</p>
              <p className="text-xs font-mono text-slate-700 truncate max-w-[180px]">{session?.sessionId || 'active'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Security Credentials Card */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <KeyRound className="text-teal-600" size={20} />
              Password & Security
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Ensure your administrator credentials are regularly updated for security compliance.
            </p>
          </div>

          <Button
            variant="outline"
            onClick={() => {
              resetPasswordForm();
              setIsPasswordModalOpen(true);
            }}
            leftIcon={<KeyRound size={16} />}
          >
            Change Password
          </Button>
        </div>
      </div>

      {/* CHANGE PASSWORD MODAL */}
      <Modal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        title="Update Account Password"
        description="Enter your current password and choose a secure new password."
      >
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <Input
            label="Current Password"
            type="password"
            placeholder="••••••••"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />

          <Input
            label="New Password"
            type="password"
            placeholder="Minimum 6 characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />

          <Input
            label="Confirm New Password"
            type="password"
            placeholder="Repeat new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsPasswordModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={passwordMutation.isPending}>
              Update Password
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
