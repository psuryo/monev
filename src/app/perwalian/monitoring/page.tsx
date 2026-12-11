'use client';

import React, { Suspense } from 'react';
import { Navbar } from '@/components/Navbar';
import { StudentConsultationTracker } from '@/components/StudentConsultationTracker';
import { PageHeader, SkeletonRows } from '@/components/ui';

export default function PerwalianMonitoringPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100">
      <Navbar />
      <main className="app-container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <PageHeader eyebrow="Perwalian" title="Monitoring Konsultasi Perwalian" />
        <Suspense fallback={<SkeletonRows rows={6} className="p-6" />}>
          <StudentConsultationTracker />
        </Suspense>
      </main>
    </div>
  );
}
