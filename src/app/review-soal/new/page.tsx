'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { ReviewSoalFormEditor } from '@/components/ReviewSoalFormEditor';

function NewReviewSoalContent() {
  const searchParams = useSearchParams();
  const soalId = searchParams.get('soalId') || undefined;

  return <ReviewSoalFormEditor isEditMode={false} soalId={soalId} />;
}

export default function NewReviewSoalPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100">
      <Navbar />
      <main className="py-6">
        <Suspense
          fallback={
            <div className="max-w-5xl mx-auto px-4 py-12 text-center text-xs text-slate-500">
              Memuat formulir Review Soal...
            </div>
          }
        >
          <NewReviewSoalContent />
        </Suspense>
      </main>
    </div>
  );
}
