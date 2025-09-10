'use client';

import { useState, useEffect, useRef } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';


pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

export default function ExecutiveReview({ processId, formId }) {
  const [mappings, setMappings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pdfPath, setPdfPath] = useState(null);
  const [numPages, setNumPages] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.0);
  const [highlightedField, setHighlightedField] = useState(null);
  const [formData, setFormData] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);

  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (processId) {
      fetchMappings();
    }
  }, [processId, formId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      redrawCanvas();
    }, 100);
    return () => clearTimeout(timer);
  }, [mappings, currentPage, scale, highlightedField]);

  const fetchMappings = async () => {
    try {
      setLoading(true);
      

      const processResponse = await fetch('/api/get-pdf-process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ process_id: processId }),
      });
      
      if (processResponse.ok) {
        const processData = await processResponse.json();
        if (processData.success && processData.data) {
          setPdfPath(processData.data.pdf_path);
        }
      }
      

      const response = await fetch('/app_admin/api/fetch-create-table/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          process_id: processId,
          form_id: formId
        }),
      });

      const data = await response.json();
      console.log('Raw API response:', data);
      
      if (Array.isArray(data)) {

        const transformedMappings = data.map(item => ({
          id: item.id,
          field_name: item.field_name,
          field_header: item.field_header,
          field_type: item.field_type,
          required: item.required,
          page: item.annotation?.page || 1,
          bbox: item.annotation?.bbox ? [
            item.annotation.bbox.x1,
            item.annotation.bbox.y1,
            item.annotation.bbox.x2,
            item.annotation.bbox.y2
          ] : null,
          metadata: {
            placeholder: item.placeholder,
            required: item.required,
            max_length: item.max_length
          }
        }));
        
        console.log('Transformed mappings:', transformedMappings);
        setMappings(transformedMappings);
      }
    } catch (error) {
      console.error('Error fetching mappings:', error);
    } finally {
      setLoading(false);
    }
  };

  const redrawCanvas = () => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) {
      console.log('Canvas or container not found');
      return;
    }


    const pdfPage = container.querySelector('.react-pdf__Page canvas');
    if (!pdfPage) {
      console.log('PDF page canvas not found, retrying...');
      setTimeout(redrawCanvas, 100);
      return;
    }

    const pageRect = pdfPage.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    

    canvas.width = pageRect.width;
    canvas.height = pageRect.height;

    canvas.style.position = 'absolute';
    canvas.style.left = '0px';
    canvas.style.top = '0px';
    canvas.style.width = `${pageRect.width}px`;
    canvas.style.height = `${pageRect.height}px`;
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '10';

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!highlightedField) {
      console.log('No highlighted field to draw');
      return;
    }

    const mapping = mappings.find(m => m.id === highlightedField.id);
    if (!mapping) {
      console.log('Highlighted field mapping not found:', highlightedField);
      return;
    }

    if (mapping.page !== currentPage) {
      console.log('Highlighted field is on page', mapping.page, 'but current page is', currentPage);
      return;
    }


    const bbox = mapping.bbox;
    if (!bbox || !Array.isArray(bbox) || bbox.length !== 4) {
      console.log('Invalid bbox for mapping:', mapping, 'bbox:', bbox);
      return;
    }
    
    console.log('Drawing highlighted field:', mapping.field_name, 'bbox:', bbox, 'scale:', scale, 'page:', mapping.page);
    

    const x = bbox[0] * scale;
    const y = bbox[1] * scale;
    const width = (bbox[2] - bbox[0]) * scale;
    const height = (bbox[3] - bbox[1]) * scale;

    console.log('Calculated highlight position:', { x, y, width, height });


    if (x < 0 || y < 0 || width <= 0 || height <= 0) {
      console.log('Invalid calculated positions, skipping draw');
      return;
    }

    ctx.fillStyle = 'rgba(59, 130, 246, 0.4)';
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = '#3B82F6';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, width, height);
    

    const labelText = mapping.field_header || mapping.field_name;
    ctx.font = 'bold 14px Arial';
    const textWidth = ctx.measureText(labelText).width;
    
    ctx.fillStyle = 'rgba(59, 130, 246, 0.9)';
    ctx.fillRect(x, y - 25, textWidth + 12, 20);
    ctx.fillStyle = 'white';
    ctx.fillText(labelText, x + 6, y - 10);
    
    console.log('Successfully drew highlight for:', labelText);
  };

  const handleFieldClick = (mapping) => {
    console.log('Field clicked:', mapping);
    setHighlightedField(mapping);

    if (mapping.page !== currentPage) {
      setCurrentPage(mapping.page);
    }

    setTimeout(() => {
      redrawCanvas();
    }, 100);
  };

  const handleFormSubmit = async () => {
    setIsSubmitting(true);
    setSubmitStatus(null);

    try {

      const requiredFields = mappings.filter(m => m.required);
      const missingFields = requiredFields.filter(m => !formData[m.field_name] || formData[m.field_name].trim() === '');
      
      if (missingFields.length > 0) {
        alert(`Please fill in all required fields: ${missingFields.map(f => f.field_header).join(', ')}`);
        setIsSubmitting(false);
        return;
      }


      const submissionData = {
        process_id: processId,
        form_id: formId,
        form_data: formData,
        submitted_at: new Date().toISOString(),
        status: 'submitted'
      };


      const response = await fetch('/api/form-submission', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submissionData),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success) {
        setSubmitStatus('success');
        alert('Form submitted successfully!');

      } else {
        throw new Error(result.message || 'Submission failed');
      }
    } catch (error) {
      console.error('Form submission error:', error);
      setSubmitStatus('error');
      alert(`Failed to submit form: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormDataChange = (fieldName, value) => {
    setFormData(prev => ({
      ...prev,
      [fieldName]: value
    }));
  };

  const renderFormField = (mapping) => {
    const fieldName = mapping.field_name;
    const fieldType = mapping.field_type;
    const value = formData[fieldName] || '';

    const commonProps = {
      id: fieldName,
      name: fieldName,
      value: value,
      onChange: (e) => handleFormDataChange(fieldName, e.target.value),
      placeholder: mapping.metadata?.placeholder || mapping.field_header,
      required: mapping.required,
      className: "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900"
    };

    switch (fieldType) {
      case 'DateField':
        return <input type="date" {...commonProps} />;
      case 'NumberField':
        return <input type="number" {...commonProps} />;
      case 'EmailField':
        return <input type="email" {...commonProps} />;
      case 'TextAreaField':
        return <textarea {...commonProps} rows={3} />;
      case 'SelectField':
        const options = JSON.parse(mapping.field_options || '[]');
        return (
          <select {...commonProps}>
            <option value="">Select...</option>
            {options.map((option, index) => (
              <option key={index} value={option}>{option}</option>
            ))}
          </select>
        );
      default:
        return <input type="text" {...commonProps} maxLength={mapping.max_length || undefined} />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Loading mappings...</span>
      </div>
    );
  }

  if (mappings.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">No field mappings found for this process.</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen">

      <div className="w-96 bg-gradient-to-b from-white to-gray-50 border-r border-gray-200 shadow-lg overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-900">Form Fields</h3>
            <div className="bg-emerald-100 text-emerald-800 text-xs font-semibold px-3 py-1 rounded-full">
              {mappings.length} fields
            </div>
          </div>
          
          <div className="space-y-4">
            {mappings.map((mapping) => (
              <div
                key={mapping.id}
                className={`group relative bg-white rounded-xl border-2 cursor-pointer transition-all duration-300 hover:shadow-lg ${
                  highlightedField?.id === mapping.id 
                    ? 'border-blue-400 bg-gradient-to-r from-blue-50 to-indigo-50 shadow-lg scale-[1.02]' 
                    : 'border-gray-200 hover:border-blue-200 hover:bg-blue-50/30'
                }`}
                onClick={() => handleFieldClick(mapping)}
              >
                <div className="p-5">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center space-x-2">
                      <label className="text-sm font-semibold text-gray-800">
                        {mapping.field_header}
                      </label>
                      {mapping.required && (
                        <span className="bg-red-100 text-red-700 text-xs font-medium px-2 py-0.5 rounded-full">
                          Required
                        </span>
                      )}
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                        Page {mapping.page}
                      </span>
                      {highlightedField?.id === mapping.id && (
                        <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                      )}
                    </div>
                  </div>
                  

                  <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                        <span className="text-sm text-gray-700 font-medium">
                          {mapping.field_header}
                        </span>
                      </div>
                      <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded border">
                        {mapping.field_type}
                      </span>
                    </div>
                    {mapping.metadata?.placeholder && (
                      <div className="mt-2 text-xs text-gray-500 italic">
                        Expected: {mapping.metadata.placeholder}
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2 text-gray-500">
                      <span className="bg-gray-100 px-2 py-1 rounded">{mapping.field_type}</span>
                      <span>•</span>
                      <span>{mapping.field_name}</span>
                    </div>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity text-blue-600 font-medium">
                      Click to highlight
                    </div>
                  </div>
                </div>
                

                {highlightedField?.id === mapping.id && (
                  <div className="absolute -left-1 top-1/2 transform -translate-y-1/2 w-1 h-8 bg-gradient-to-b from-blue-500 to-indigo-600 rounded-full"></div>
                )}
              </div>
            ))}
          </div>
          
          <div className="mt-8 pt-6 border-t border-gray-200">
            <div className="text-center text-gray-600 text-sm mb-4">
              Click on any field above to highlight its location on the PDF
            </div>
            {highlightedField && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium text-blue-800">
                    Currently highlighting: {highlightedField.field_header}
                  </span>
                </div>
                <div className="text-xs text-blue-600 mt-1">
                  Page {highlightedField.page} • {highlightedField.field_type}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>


      <div className="flex-1 flex flex-col bg-white">
        <div className="bg-gradient-to-r from-slate-50 to-blue-50 border-b border-gray-200 p-6">
          <div className="flex justify-between items-center">

            <div className="flex items-center space-x-4">
              <div className="flex items-center bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage <= 1}
                  className="px-4 py-3 bg-white text-gray-700 hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400 transition-colors border-r border-gray-200"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <div className="px-6 py-3 bg-white text-gray-900 font-semibold min-w-[120px] text-center">
                  Page {currentPage} of {numPages}
                </div>
                <button
                  onClick={() => setCurrentPage(Math.min(numPages, currentPage + 1))}
                  disabled={currentPage >= numPages}
                  className="px-4 py-3 bg-white text-gray-700 hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400 transition-colors border-l border-gray-200"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="flex items-center space-x-6">

              <div className="flex items-center space-x-3 bg-white rounded-xl shadow-sm border border-gray-200 px-4 py-3">
                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                </svg>
                <label className="text-sm font-medium text-gray-700">Zoom:</label>
                <select
                  value={scale}
                  onChange={(e) => setScale(parseFloat(e.target.value))}
                  className="text-sm font-medium text-gray-900 bg-transparent border-none focus:outline-none cursor-pointer"
                >
                  <option value={0.5}>50%</option>
                  <option value={0.75}>75%</option>
                  <option value={1.0}>100%</option>
                  <option value={1.25}>125%</option>
                  <option value={1.5}>150%</option>
                </select>
              </div>

              {highlightedField && (
                <div className="flex items-center space-x-2 bg-blue-100 text-blue-800 px-4 py-3 rounded-xl border border-blue-200">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium">Highlighting: {highlightedField.field_header}</span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between text-sm">
            <div className="flex items-center space-x-4 text-gray-600">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span>Current Page: {mappings.filter(m => m.page === currentPage).length} fields</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
                <span>Total: {mappings.length} fields mapped</span>
              </div>
            </div>
            <div className="text-gray-500">
              Click form fields on the left to highlight their location on the PDF
            </div>
          </div>
        </div>

        <div className="flex-1 relative overflow-auto bg-gray-100" ref={containerRef}>
          {pdfPath ? (
            <Document
              file={pdfPath}
              onLoadSuccess={({ numPages }) => {
                console.log('PDF loaded with', numPages, 'pages');
                setNumPages(numPages);
              }}
              className="flex justify-center"
              loading={
                <div className="flex items-center justify-center h-96">
                  <div className="text-center">
                    <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading PDF...</p>
                  </div>
                </div>
              }
              error={
                <div className="flex items-center justify-center h-96">
                  <div className="text-center text-red-600">
                    <p>Failed to load PDF: {pdfPath}</p>
                    <p className="text-sm text-gray-500 mt-2">Check console for details</p>
                  </div>
                </div>
              }
            >
              <Page
                pageNumber={currentPage}
                scale={scale}
                className="relative shadow-lg"
                onLoadSuccess={() => {
                  console.log('PDF page', currentPage, 'loaded, redrawing canvas in 300ms');
                  setTimeout(() => {
                    redrawCanvas();
                  }, 300);
                }}
                loading={
                  <div className="flex items-center justify-center h-96 bg-gray-100">
                    <div className="text-center">
                      <div className="w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                      <p className="text-gray-600 text-sm">Loading page {currentPage}...</p>
                    </div>
                  </div>
                }
              />
            </Document>
          ) : (
            <div className="flex items-center justify-center h-96">
              <div className="text-center text-gray-500">
                <p>No PDF specified.</p>
                <p className="text-sm mt-2">Process ID: {processId}</p>
              </div>
            </div>
          )}
          
          <canvas
            ref={canvasRef}
            className="absolute top-0 left-0 pointer-events-none"
            style={{ zIndex: 10 }}
          />
        </div>
      </div>
    </div>
  );
}
