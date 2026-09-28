import type { Metadata } from 'next';
import './globals.css';
import { AppProviders } from '@/components/providers/query-provider';
import { ENV } from '@/config/env.config';

export const metadata: Metadata = {
  title: `${ENV.APP_NAME} - Admin Portal`,
  description: 'Enterprise water management and IoT device telemetry administration portal',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
