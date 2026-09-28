'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { authService } from '@/services/auth.service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';
import { Droplets, Phone, ArrowLeft, KeyRound, CheckCircle2 } from 'lucide-react';
import { ENV } from '@/config/env.config';

export default function ForgotPasswordPage() {
  const [mobile, setMobile] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobile.trim()) {
      toast.error('Please enter your registered mobile number');
      return;
    }

    setIsLoading(true);
    try {
      await authService.sendOtp(mobile.trim());
      setSubmitted(true);
      toast.success('Password reset instructions sent via SMS');
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Could not request password reset. Please contact super administrator.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-4 sm:p-6 lg:p-8">
      <div className="relative w-full max-w-md">
        <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-8 shadow-2xl backdrop-blur-xl">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-teal-500 to-cyan-400 text-white shadow-lg shadow-teal-500/30 mb-4">
              <KeyRound size={28} />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white">Reset Password</h2>
            <p className="mt-1 text-xs text-slate-400">
              Enter your registered mobile number to receive reset credentials.
            </p>
          </div>

          {!submitted ? (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input
                label="Registered Mobile Number"
                placeholder="e.g. 9876543210"
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                leftIcon={<Phone size={18} />}
                required
              />

              <Button type="submit" isLoading={isLoading} className="w-full mt-2" size="lg">
                Send Reset Code
              </Button>
            </form>
          ) : (
            <div className="mt-6 text-center space-y-4">
              <div className="flex items-center justify-center text-emerald-400">
                <CheckCircle2 size={48} />
              </div>
              <p className="text-sm text-slate-200">
                Verification code and password recovery instructions have been sent to <span className="font-bold text-teal-400">{mobile}</span>.
              </p>
            </div>
          )}

          <div className="mt-6 border-t border-slate-800 pt-4 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 text-xs font-semibold text-teal-400 hover:text-teal-300 transition-colors"
            >
              <ArrowLeft size={14} />
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
