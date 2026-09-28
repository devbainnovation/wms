'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { authService } from '@/services/auth.service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';
import { Droplets, Lock, User, Phone, KeyRound, ShieldCheck, ArrowRight } from 'lucide-react';
import { ENV } from '@/config/env.config';

type LoginTab = 'password' | 'otp';

export default function LoginPage() {
  const [tab, setTab] = useState<LoginTab>('password');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { login } = useAuth();
  const router = useRouter();

  // Password Login Handler
  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      toast.error('Please enter your username and password');
      return;
    }

    setIsLoading(true);
    try {
      const data = await authService.loginWithPassword({
        username: username.trim(),
        password,
      });

      toast.success('Welcome back! Authentication successful.');
      login(data);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Login failed. Please check your credentials.'));
    } finally {
      setIsLoading(false);
    }
  };

  // Request OTP Handler
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanMobile = mobile.trim();
    if (!cleanMobile) {
      toast.error('Please enter your registered mobile number');
      return;
    }

    setIsLoading(true);
    try {
      await authService.sendOtp(cleanMobile);
      setOtpSent(true);
      toast.success('Verification OTP sent to your registered mobile number');
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Failed to send OTP. Please check the mobile number.'));
    } finally {
      setIsLoading(false);
    }
  };

  // Verify OTP Login Handler
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp.trim()) {
      toast.error('Please enter the OTP');
      return;
    }

    setIsLoading(true);
    try {
      const data = await authService.verifyOtp({
        mobile: mobile.trim(),
        otp: otp.trim(),
      });

      toast.success('OTP verified successfully!');
      login(data);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Invalid or expired OTP.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-4 sm:p-6 lg:p-8">
      {/* Background Decorative Mesh Orbs */}
      <div className="pointer-events-none absolute -top-40 -left-40 h-96 w-96 rounded-full bg-teal-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl" />

      <div className="relative w-full max-w-md">
        {/* Brand Card */}
        <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-8 shadow-2xl backdrop-blur-xl">
          {/* Logo & Header */}
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-teal-500 to-cyan-400 text-white shadow-lg shadow-teal-500/30 mb-4">
              <Droplets size={32} />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white">{ENV.APP_NAME}</h2>
            <p className="mt-1 text-xs text-slate-400">Admin Telemetry & Control Management</p>
          </div>

          {/* Login Mode Toggle Tabs */}
          <div className="mt-6 flex rounded-xl bg-slate-800/80 p-1 border border-slate-700/60">
            <button
              type="button"
              onClick={() => {
                setTab('password');
                setOtpSent(false);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-all ${
                tab === 'password'
                  ? 'bg-gradient-to-r from-teal-600 to-cyan-700 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Password
            </button>
            <button
              type="button"
              onClick={() => setTab('otp')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-all ${
                tab === 'otp'
                  ? 'bg-gradient-to-r from-teal-600 to-cyan-700 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Mobile OTP
            </button>
          </div>

          {/* Form Content */}
          <div className="mt-6">
            {tab === 'password' ? (
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <Input
                  label="Username / Mobile"
                  placeholder="Enter username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  leftIcon={<User size={18} />}
                  required
                />
                <Input
                  label="Password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  leftIcon={<Lock size={18} />}
                  required
                />

                <div className="flex items-center justify-end">
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-teal-400 hover:text-teal-300 transition-colors"
                  >
                    Forgot password?
                  </Link>
                </div>

                <Button type="submit" isLoading={isLoading} className="w-full mt-2" size="lg">
                  Sign In to Dashboard
                </Button>
              </form>
            ) : !otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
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
                  Send OTP Code
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="rounded-xl border border-teal-500/20 bg-teal-500/10 p-3 text-xs text-teal-300 text-center">
                  OTP sent to <span className="font-bold">{mobile}</span>
                </div>

                <Input
                  label="Enter 6-Digit OTP"
                  placeholder="Enter OTP"
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  leftIcon={<KeyRound size={18} />}
                  required
                />

                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => setOtpSent(false)}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    Change Number
                  </button>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={isLoading}
                    className="text-teal-400 hover:text-teal-300 font-medium transition-colors"
                  >
                    Resend Code
                  </button>
                </div>

                <Button type="submit" isLoading={isLoading} className="w-full mt-2" size="lg">
                  Verify & Sign In
                </Button>
              </form>
            )}
          </div>

          {/* Footer Security Pill */}
          <div className="mt-8 flex items-center justify-center gap-2 text-center text-xs text-slate-500">
            <ShieldCheck size={16} className="text-teal-500" />
            <span>End-to-end TLS Encrypted Management</span>
          </div>
        </div>
      </div>
    </div>
  );
}
