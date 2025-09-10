'use client';

import { useState } from 'react';
import PdfUpload from '@/components/PdfUpload';
import PdfFieldMapper from '@/components/PdfFieldMapper';
import ExecutiveReview from '@/components/ExecutiveReview';

export default function Home() {
  const [currentStep, setCurrentStep] = useState('upload');
  const [pdfData, setPdfData] = useState(null);
  const [processId, setProcessId] = useState(null);
  const [formId, setFormId] = useState(20);

  const handleUploadSuccess = (data) => {
    setPdfData(data);
    setProcessId(data.process_id);
    setCurrentStep('mapping');
  };

  const handleMappingComplete = (mappings) => {
    setCurrentStep('review');
  };

  const resetWorkflow = () => {
    setCurrentStep('upload');
    setPdfData(null);
    setProcessId(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">

      <header className="bg-white/80 backdrop-blur-md shadow-lg border-b border-white/20 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                  PDF Field Mapping
                </h1>
                <p className="text-sm text-gray-600">Annotation Management System</p>
              </div>
            </div>
            

            <div className="flex items-center space-x-2 bg-white/60 backdrop-blur-sm rounded-full px-6 py-3 shadow-lg">
              <div className={`flex items-center transition-all duration-300 ${currentStep === 'upload' ? 'text-blue-600 scale-105' : currentStep === 'mapping' || currentStep === 'review' ? 'text-emerald-600' : 'text-gray-400'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300 ${currentStep === 'upload' ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg' : currentStep === 'mapping' || currentStep === 'review' ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white' : 'bg-gray-100 text-gray-500'}`}>
                  {currentStep === 'mapping' || currentStep === 'review' ? '✓' : '1'}
                </div>
                <span className="ml-3 text-sm font-semibold">Upload PDF</span>
              </div>
              
              <div className={`w-12 h-1 rounded-full transition-all duration-500 ${currentStep === 'mapping' || currentStep === 'review' ? 'bg-gradient-to-r from-emerald-400 to-emerald-600' : 'bg-gray-200'}`}></div>
              
              <div className={`flex items-center transition-all duration-300 ${currentStep === 'mapping' ? 'text-blue-600 scale-105' : currentStep === 'review' ? 'text-emerald-600' : 'text-gray-400'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300 ${currentStep === 'mapping' ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg' : currentStep === 'review' ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white' : 'bg-gray-100 text-gray-500'}`}>
                  {currentStep === 'review' ? '✓' : '2'}
                </div>
                <span className="ml-3 text-sm font-semibold">Field Mapping</span>
              </div>
              
              <div className={`w-12 h-1 rounded-full transition-all duration-500 ${currentStep === 'review' ? 'bg-gradient-to-r from-emerald-400 to-emerald-600' : 'bg-gray-200'}`}></div>
              
              <div className={`flex items-center transition-all duration-300 ${currentStep === 'review' ? 'text-blue-600 scale-105' : 'text-gray-400'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300 ${currentStep === 'review' ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg' : 'bg-gray-100 text-gray-500'}`}>
                  3
                </div>
                <span className="ml-3 text-sm font-semibold">Executive Review</span>
              </div>
            </div>


            {currentStep !== 'upload' && (
              <button
                onClick={resetWorkflow}
                className="group px-6 py-3 text-sm font-semibold text-gray-700 bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl hover:bg-white hover:shadow-lg transition-all duration-300 hover:scale-105"
              >
                <div className="flex items-center space-x-2">
                  <svg className="w-4 h-4 group-hover:rotate-180 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  <span>Start Over</span>
                </div>
              </button>
            )}
          </div>
        </div>
      </header>


      <main className="max-w-7xl mx-auto py-6">
        {currentStep === 'upload' && (
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full mb-6 shadow-lg">
                <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              <h2 className="text-4xl font-bold bg-gradient-to-r from-gray-900 via-blue-800 to-indigo-800 bg-clip-text text-transparent mb-6">
                Upload Your PDF Document
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
                Start by uploading a PDF document that you want to create field mappings for. 
                Our system will process your PDF and prepare it for interactive field mapping with advanced annotation capabilities.
              </p>
              <div className="flex items-center justify-center space-x-8 mt-8 text-sm text-gray-500">
                <div className="flex items-center space-x-2">
                  <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Secure Upload</span>
                </div>
                <div className="flex items-center space-x-2">
                  <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <span>Fast Processing</span>
                </div>
                <div className="flex items-center space-x-2">
                  <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Multi-page Support</span>
                </div>
              </div>
            </div>
            
            <div className="flex justify-center">
              <PdfUpload onUploadSuccess={handleUploadSuccess} />
            </div>
          </div>
        )}

        {currentStep === 'mapping' && pdfData && (
          <div className="bg-white/50 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-8 text-white">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-3xl font-bold mb-2">
                    Interactive Field Mapping
                  </h2>
                  <p className="text-blue-100 text-lg">
                    {pdfData.filename} • {pdfData.total_pages} page{pdfData.total_pages > 1 ? 's' : ''}
                  </p>
                </div>
              </div>
              <div className="mt-6 bg-white/10 rounded-lg p-4">
                <p className="text-blue-50">
                  Draw bounding boxes around form fields and configure their properties. 
                  Navigate through all pages to map all required fields for comprehensive form generation.
                </p>
              </div>
            </div>
            
            <PdfFieldMapper 
              pdfData={pdfData} 
              onMappingComplete={handleMappingComplete}
            />
          </div>
        )}

        {currentStep === 'review' && processId && (
          <div className="bg-white/50 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-8 text-white">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-3xl font-bold mb-2">
                    Executive Review & Form Interaction
                  </h2>
                  <p className="text-emerald-100 text-lg">
                    Process {processId} • Form {formId}
                  </p>
                </div>
              </div>
              <div className="mt-6 bg-white/10 rounded-lg p-4">
                <p className="text-emerald-50">
                  Review your field mappings and interact with the generated form. 
                  Click on form fields to highlight their corresponding regions in the PDF viewer.
                </p>
              </div>
            </div>
            
            <ExecutiveReview 
              processId={processId} 
              formId={formId}
            />
          </div>
        )}
      </main>
    </div>
  );
}
