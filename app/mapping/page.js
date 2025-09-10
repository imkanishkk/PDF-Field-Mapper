'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import PdfFieldMapper from '@/components/PdfFieldMapper';

export default function MappingPage() {
  const searchParams = useSearchParams();
  const [pdfData, setPdfData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const processId = searchParams.get('process_id');
    const filename = searchParams.get('filename');
    const path = searchParams.get('path');
    const totalPages = searchParams.get('total_pages');
    const formId = searchParams.get('form_id');

    if (processId && filename && path) {
      setPdfData({
        process_id: parseInt(processId),
        filename,
        path,
        total_pages: parseInt(totalPages) || 1,
        form_id: parseInt(formId) || 20
      });
    }
    setLoading(false);
  }, [searchParams]);

  const handleMappingComplete = (mappings) => {

    const params = new URLSearchParams({
      process_id: pdfData.process_id.toString(),
      form_id: pdfData.form_id.toString()
    });
    window.location.href = `/review?${params.toString()}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Loading...</span>
      </div>
    );
  }

  if (!pdfData) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">No PDF Data Found</h2>
          <p className="text-gray-600 mb-4">Please upload a PDF first.</p>
          <a
            href="/"
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Go to Upload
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
              Field Mapping: {pdfData.filename}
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

      <PdfFieldMapper 
        pdfData={pdfData} 
        onMappingComplete={handleMappingComplete}
      />
    </div>
  );
}
