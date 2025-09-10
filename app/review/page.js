'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import ExecutiveReview from '@/components/ExecutiveReview';

export default function ReviewPage() {
  const searchParams = useSearchParams();
  const [processId, setProcessId] = useState(null);
  const [formId, setFormId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const process_id = searchParams.get('process_id');
    const form_id = searchParams.get('form_id');

    if (process_id) {
      setProcessId(parseInt(process_id));
      setFormId(parseInt(form_id) || 20);
    }
    setLoading(false);
  }, [searchParams]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Loading...</span>
      </div>
    );
  }

  if (!processId) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">No Process ID Found</h2>
          <p className="text-gray-600 mb-4">Please complete the field mapping first.</p>
          <a
            href="/"
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Go to Home
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-2xl font-bold text-gray-900">
              Executive Review - Process {processId}
            </h1>
            <a
              href="/"
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Back to Home
            </a>
          </div>
        </div>
      </header>

      <ExecutiveReview processId={processId} formId={formId} />
    </div>
  );
}
