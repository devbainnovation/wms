'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '@/services/dashboard.service';
import { MetricCard } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { ErrorState } from '@/components/common/error-state';
import {
  Cpu,
  Users,
  CheckCircle,
  PauseCircle,
  Link2Off,
  UserCheck,
  UserX,
  UsersRound,
  RefreshCw,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function DashboardPage() {
  const router = useRouter();

  const {
    data: summary,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['admin-dashboard-summary'],
    queryFn: () => dashboardService.getSummary(),
    refetchInterval: 60 * 1000, // Auto refresh every 60s
  });

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size={32} text="Loading dashboard metrics..." />
      </div>
    );
  }

  if (isError || !summary) {
    return (
      <ErrorState
        title="Failed to Load Dashboard Metrics"
        message="Unable to fetch system telemetry. Please ensure the backend server is reachable."
        onRetry={() => refetch()}
      />
    );
  }

  // 8 Summary Cards matching Flutter specification
  const cards = [
    {
      title: 'Total Devices',
      value: summary.totalDevices,
      icon: <Cpu size={22} />,
      gradient: 'bg-gradient-to-br from-blue-600 via-sky-600 to-teal-500',
      subtitle: 'Registered hardware nodes',
      href: '/devices',
    },
    {
      title: 'Total Customers',
      value: summary.totalCustomers,
      icon: <Users size={22} />,
      gradient: 'bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700',
      subtitle: 'Active & pending consumer accounts',
      href: '/customers',
    },
    {
      title: 'Active Devices',
      value: summary.totalActiveDevices,
      icon: <CheckCircle size={22} />,
      gradient: 'bg-gradient-to-br from-teal-500 to-emerald-600',
      subtitle: 'Online and transmitting telemetry',
      href: '/devices',
    },
    {
      title: 'Inactive Devices',
      value: summary.totalInactiveDevices,
      icon: <PauseCircle size={22} />,
      gradient: 'bg-gradient-to-br from-amber-500 to-orange-600',
      subtitle: 'Offline or disabled devices',
      href: '/devices',
    },
    {
      title: 'Unassigned Devices',
      value: summary.totalUnassignedDevices,
      icon: <Link2Off size={22} />,
      gradient: 'bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-500',
      subtitle: 'Ready for customer allocation',
      href: '/devices?filter=unassigned',
    },
    {
      title: 'Active Customers',
      value: summary.totalActiveCustomers,
      icon: <UserCheck size={22} />,
      gradient: 'bg-gradient-to-br from-green-600 to-teal-700',
      subtitle: 'Operational consumer accounts',
      href: '/customers',
    },
    {
      title: 'Inactive Customers',
      value: summary.totalInactiveCustomers,
      icon: <UserX size={22} />,
      gradient: 'bg-gradient-to-br from-rose-500 to-pink-600',
      subtitle: 'Suspended or disabled accounts',
      href: '/customers',
    },
    {
      title: 'Unassigned Customers',
      value: summary.totalUnassignedCustomers,
      icon: <UsersRound size={22} />,
      gradient: 'bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900',
      subtitle: 'Accounts without assigned devices',
      href: '/customers',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-teal-950 p-6 sm:p-8 text-white shadow-xl border border-slate-800">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300 border border-teal-500/30 mb-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Live System Telemetry
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">System Telemetry & Controls</h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-300 max-w-xl">
            Real-time infrastructure oversight for automated irrigation, tank sensors, and field controllers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            isLoading={isFetching}
            leftIcon={<RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />}
            className="bg-white/10 hover:bg-white/20 text-white border-white/20"
          >
            Refresh Data
          </Button>
        </div>
      </div>

      {/* 8 Grid Metric Cards */}
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">
          Hardware & Consumer Analytics
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
            <MetricCard
              key={card.title}
              title={card.title}
              value={card.value}
              icon={card.icon}
              gradient={card.gradient}
              subtitle={card.subtitle}
              onClick={() => router.push(card.href)}
            />
          ))}
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        <div
          onClick={() => router.push('/customers')}
          className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm hover:border-teal-500 hover:shadow-md transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-teal-50 p-3 text-teal-600 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                <Users size={24} />
              </div>
              <div>
                <h4 className="font-bold text-slate-900">Manage Customers</h4>
                <p className="text-xs text-slate-500">Create customers and allocate valve/tank controllers.</p>
              </div>
            </div>
            <ArrowRight size={18} className="text-slate-400 group-hover:text-teal-600 group-hover:translate-x-1 transition-all" />
          </div>
        </div>

        <div
          onClick={() => router.push('/devices')}
          className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm hover:border-teal-500 hover:shadow-md transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-cyan-50 p-3 text-cyan-600 group-hover:bg-cyan-600 group-hover:text-white transition-colors">
                <Cpu size={24} />
              </div>
              <div>
                <h4 className="font-bold text-slate-900">Device Inventory & Components</h4>
                <p className="text-xs text-slate-500">Configure GPIO pins, valves, sensors, and firmware version.</p>
              </div>
            </div>
            <ArrowRight size={18} className="text-slate-400 group-hover:text-cyan-600 group-hover:translate-x-1 transition-all" />
          </div>
        </div>
      </div>
    </div>
  );
}
