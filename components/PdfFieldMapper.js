'use client';

import { useState, useRef, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';


pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

export default function PdfFieldMapper({ pdfData, onMappingComplete }) {
  const [numPages, setNumPages] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPoint, setStartPoint] = useState(null);
  const [currentBox, setCurrentBox] = useState(null);
  const [mappings, setMappings] = useState([]);
  const [showFieldForm, setShowFieldForm] = useState(false);
  const [selectedBox, setSelectedBox] = useState(null);
  const [fieldForm, setFieldForm] = useState({
    field_name: '',
    field_header: '',
    field_type: 'CharField',
    required: false,
    max_length: 0,
    placeholder: ''
  });

  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const fieldTypes = [
    'CharField',
    'DateField',
    'NumberField',
    'EmailField',
    'TextAreaField',
    'SelectField'
  ];

  useEffect(() => {
    if (canvasRef.current && containerRef.current) {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
      redrawCanvas();
    }
  }, [currentPage, mappings, currentBox, scale]);

  const redrawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);


    const pagemappings = mappings.filter(m => m.page === currentPage);
    pagemappings.forEach((mapping, index) => {
      ctx.strokeStyle = '#3B82F6';
      ctx.lineWidth = 2;
      ctx.strokeRect(mapping.bbox[0] * scale, mapping.bbox[1] * scale, 
                    (mapping.bbox[2] - mapping.bbox[0]) * scale, 
                    (mapping.bbox[3] - mapping.bbox[1]) * scale);
      

      ctx.fillStyle = '#3B82F6';
      ctx.font = '12px Arial';
      ctx.fillText(mapping.field_name, mapping.bbox[0] * scale, mapping.bbox[1] * scale - 5);
    });


    if (currentBox) {
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(currentBox.x * scale, currentBox.y * scale, currentBox.width * scale, currentBox.height * scale);
      ctx.setLineDash([]);
    }
  };

  const handleMouseDown = (e) => {
    if (showFieldForm) return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;
    
    setIsDrawing(true);
    setStartPoint({ x, y });
    setCurrentBox({ x, y, width: 0, height: 0 });
  };

  const handleMouseMove = (e) => {
    if (!isDrawing || !startPoint) return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;
    
    const width = x - startPoint.x;
    const height = y - startPoint.y;
    
    setCurrentBox({
      x: Math.min(startPoint.x, x),
      y: Math.min(startPoint.y, y),
      width: Math.abs(width),
      height: Math.abs(height)
    });
  };

  const handleMouseUp = (e) => {
    if (!isDrawing || !currentBox || currentBox.width < 10 || currentBox.height < 10) {
      setIsDrawing(false);
      setCurrentBox(null);
      return;
    }
    
    setIsDrawing(false);
    setSelectedBox({
      ...currentBox,
      page: currentPage
    });
    setShowFieldForm(true);
  };

  const handleFieldFormSubmit = (e) => {
    e.preventDefault();
    

    if (!selectedBox) {
      alert('No field area selected. Please draw a field area first.');
      return;
    }
    
    if (!fieldForm.field_name || fieldForm.field_name.trim() === '') {
      alert('Please enter a field name');
      return;
    }


    const existingField = mappings.find(m => m.field_name === fieldForm.field_name.trim());
    if (existingField) {
      alert('A field with this name already exists. Please use a different name.');
      return;
    }

    const newMapping = {
      process: pdfData.process_id,
      form_id: pdfData.form_id || 1,
      field_id: Date.now(), 
      field_name: fieldForm.field_name.trim(),
      field_header: fieldForm.field_header.trim() || fieldForm.field_name.trim(),
      bbox: [
        Math.round(selectedBox.x / scale),
        Math.round(selectedBox.y / scale),
        Math.round((selectedBox.x + selectedBox.width) / scale),
        Math.round((selectedBox.y + selectedBox.height) / scale)
      ],
      page: currentPage,
      scale: scale,
      field_type: fieldForm.field_type,
      required: fieldForm.required,
      metadata: {
        required: fieldForm.required,
        max_length: parseInt(fieldForm.max_length, 10) || 0,
        placeholder: fieldForm.placeholder.trim() || fieldForm.field_name.trim()
      }
    };

    console.log('Original selectedBox (canvas coords):', selectedBox);
    console.log('Scale factor:', scale);
    console.log('Final bbox saved to DB (PDF coords):', newMapping.bbox);

    console.log('Adding new mapping:', newMapping);
    setMappings(prevMappings => [...prevMappings, newMapping]);

    setShowFieldForm(false);
    setSelectedBox(null);
    setCurrentBox(null);
    setFieldForm({
      field_name: '',
      field_header: '',
      field_type: 'CharField',
      required: false,
      max_length: 0,
      placeholder: ''
    });
    
    alert(`Field "${newMapping.field_name}" added successfully!`);
  };

  const handleSaveMappings = async () => {
    if (mappings.length === 0) {
      alert('No field mappings to save. Please create at least one field mapping before saving.');
      return;
    }

    const invalidMappings = mappings.filter(m => !m.field_name || !m.field_type || !m.bbox || m.bbox.length !== 4);
    if (invalidMappings.length > 0) {
      console.log('Invalid mappings found:', invalidMappings);
      alert('Some field mappings are incomplete. Please check all fields have names, types, and valid coordinates.');
      return;
    }

    try {
      console.log('Saving mappings to database:', mappings);
      console.log('Each mapping bbox coordinates:', mappings.map(m => ({ name: m.field_name, bbox: m.bbox, page: m.page })));
      
      const response = await fetch('/api/pdf-annotation-mappings/bulk/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(mappings),
      });

      const result = await response.json();
      console.log('Database save response:', result);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status} - ${result.message || 'Unknown error'}`);
      }

      if (result.success) {
        console.log('✅ COORDINATES SUCCESSFULLY SAVED TO DATABASE!');
        console.log('Saved mappings:', result.data);
        alert(`Successfully saved ${mappings.length} field mappings with coordinates to database! You can now proceed to the review page.`);
        onMappingComplete && onMappingComplete(mappings);
      } else {
        throw new Error(result.message || 'Failed to save mappings');
      }
    } catch (error) {
      console.error('❌ Error saving mappings to database:', error);
      alert(`Error saving mappings: ${error.message}`);
    }
  };

  const deleteMappingAtIndex = (index) => {
    const newMappings = mappings.filter((_, i) => i !== index);
    setMappings(newMappings);
  };

  return (
    <div className="flex h-screen">

      <div className="flex-1 flex flex-col">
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
              
              <button
                onClick={handleSaveMappings}
                className="group flex items-center space-x-3 px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-semibold rounded-xl hover:from-emerald-700 hover:to-teal-700 transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105"
              >
                <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <span>Save Mappings</span>
                <div className="bg-white/20 rounded-full px-2 py-1 text-xs font-bold">
                  {mappings.length}
                </div>
              </button>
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
              {showFieldForm ? 'Drawing mode disabled' : 'Click and drag to create field mapping'}
            </div>
          </div>
        </div>

        <div className="flex-1 relative overflow-auto bg-gray-100" ref={containerRef}>
          <Document
            file={pdfData.path}
            onLoadSuccess={({ numPages }) => setNumPages(numPages)}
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
                  <p>Failed to load PDF. Please check the file path.</p>
                </div>
              </div>
            }
          >
            <Page
              pageNumber={currentPage}
              scale={scale}
              className="relative shadow-lg"
              loading={
                <div className="flex items-center justify-center h-96 bg-white">
                  <div className="text-center">
                    <div className="w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    <p className="text-gray-600 text-sm">Loading page {currentPage}...</p>
                  </div>
                </div>
              }
            />
          </Document>
          
          <canvas
            ref={canvasRef}
            className="absolute top-0 left-0 pointer-events-auto cursor-crosshair"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            style={{ zIndex: 10 }}
          />
        </div>

      </div>


      <div className="w-96 bg-white border-l border-gray-200 shadow-lg overflow-y-auto">
        <div className="p-6">

          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-900">Field Mappings</h3>
            <div className="bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded-full">
              {mappings.length} fields
            </div>
          </div>

          <div className="mb-6">
            <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Page {currentPage} Fields ({mappings.filter(m => m.page === currentPage).length})
            </h4>
            
            <div className="space-y-3">
              {mappings
                .filter(m => m.page === currentPage)
                .map((mapping, index) => (
                  <div key={index} className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-200 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center mb-2">
                          <div className="font-semibold text-gray-900">{mapping.field_name}</div>
                          {mapping.metadata?.required && (
                            <span className="ml-2 bg-red-100 text-red-800 text-xs font-medium px-2 py-0.5 rounded">
                              Required
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-gray-600 mb-1">{mapping.field_header}</div>
                        <div className="flex items-center text-xs text-gray-500">
                          <span className="bg-gray-100 px-2 py-1 rounded mr-2">{mapping.field_type}</span>
                          <span>Coords: [{mapping.bbox.map(b => Math.round(b)).join(', ')}]</span>
                        </div>
                      </div>
                      <button
                        onClick={() => deleteMappingAtIndex(mappings.indexOf(mapping))}
                        className="ml-3 text-red-500 hover:text-red-700 hover:bg-red-50 p-1 rounded transition-colors"
                        title="Delete field mapping"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              
              {mappings.filter(m => m.page === currentPage).length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="text-sm">No fields mapped on this page</p>
                  <p className="text-xs mt-1">Draw a bounding box to add a field</p>
                </div>
              )}
            </div>
          </div>


          {mappings.length > 0 && (
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                All Pages Summary
              </h4>
              
              <div className="space-y-2">
                {Array.from(new Set(mappings.map(m => m.page))).sort().map(pageNum => (
                  <div key={pageNum} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <span className="text-sm font-medium">Page {pageNum}</span>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-gray-600">
                        {mappings.filter(m => m.page === pageNum).length} fields
                      </span>
                      <button
                        onClick={() => setCurrentPage(pageNum)}
                        className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700"
                      >
                        View
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-200">
            <h4 className="font-semibold mb-3 text-blue-900 flex items-center">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              How to Use
            </h4>
            <ul className="space-y-2 text-sm text-blue-800">
              <li className="flex items-start">
                <span className="w-2 h-2 bg-blue-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                Click and drag on the PDF to draw a bounding box around a field
              </li>
              <li className="flex items-start">
                <span className="w-2 h-2 bg-blue-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                Fill in the field details in the popup form
              </li>
              <li className="flex items-start">
                <span className="w-2 h-2 bg-blue-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                Navigate between pages to map all required fields
              </li>
              <li className="flex items-start">
                <span className="w-2 h-2 bg-blue-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                Click "Save Mappings" when you're done
              </li>
            </ul>
          </div>
        </div>
      </div>

      {showFieldForm && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 rounded-t-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-white">Add Field Mapping</h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowFieldForm(false);
                    setSelectedBox(null);
                    setCurrentBox(null);
                  }}
                  className="text-white hover:text-gray-200 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <p className="text-blue-100 text-sm mt-1">Configure the properties for this field</p>
            </div>

            <div className="p-6">
              <form onSubmit={handleFieldFormSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Field Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={fieldForm.field_name}
                    onChange={(e) => setFieldForm({...fieldForm, field_name: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white text-gray-900"
                    placeholder="e.g., first_name, email, phone"
                    required
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Field Header</label>
                  <input
                    type="text"
                    value={fieldForm.field_header}
                    onChange={(e) => setFieldForm({...fieldForm, field_header: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white text-gray-900"
                    placeholder="Display name for the field"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Field Type</label>
                  <select
                    value={fieldForm.field_type}
                    onChange={(e) => setFieldForm({...fieldForm, field_type: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white text-gray-900"
                  >
                    {fieldTypes.map(type => (
                      <option key={type} value={type}>{type.replace('Field', ' Field')}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Max Length</label>
                    <input
                      type="number"
                      value={fieldForm.max_length}
                      onChange={(e) => {
                        const value = e.target.value;
                        setFieldForm({...fieldForm, max_length: value === '' ? 0 : parseInt(value, 10) || 0});
                      }}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white text-gray-900"
                      placeholder="0 = unlimited"
                      min="0"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Placeholder</label>
                    <input
                      type="text"
                      value={fieldForm.placeholder}
                      onChange={(e) => setFieldForm({...fieldForm, placeholder: e.target.value})}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white text-gray-900"
                      placeholder="Hint text"
                    />
                  </div>
                </div>

                <div className="flex items-center p-4 bg-gray-50 rounded-lg">
                  <input
                    type="checkbox"
                    id="required"
                    checked={fieldForm.required}
                    onChange={(e) => setFieldForm({...fieldForm, required: e.target.checked})}
                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                  />
                  <label htmlFor="required" className="ml-3 text-sm font-medium text-gray-700">
                    This field is required
                  </label>
                </div>

                <div className="flex space-x-3 pt-6 border-t border-gray-200">
                  <button
                    type="submit"
                    className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 px-4 rounded-lg hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all font-medium"
                  >
                    Add Field Mapping
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowFieldForm(false);
                      setSelectedBox(null);
                      setCurrentBox(null);
                    }}
                    className="flex-1 bg-gray-100 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-all font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
