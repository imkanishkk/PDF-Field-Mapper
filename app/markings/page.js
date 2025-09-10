'use client';

import { useState, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';


pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;

export default function MarkingsPage() {
  const [allMappings, setAllMappings] = useState([]);
  const [groupedMappings, setGroupedMappings] = useState({});
  const [selectedProcess, setSelectedProcess] = useState(null);
  const [pdfPath, setPdfPath] = useState('');
  const [numPages, setNumPages] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAllMappings();
  }, []);

  const fetchAllMappings = async () => {
    try {
      setLoading(true);
      const response = await fetch('/app_admin/api/fetch-create-table/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({})
      });

      if (!response.ok) {
        throw new Error('Failed to fetch mappings');
      }

      const data = await response.json();
      console.log('Fetched all mappings:', data);


      const transformedMappings = data.map(item => ({
        id: item.annotation.field_id || Date.now() + Math.random(),
        process: item.annotation.process,
        field_name: item.annotation.field_name,
        field_header: item.annotation.field_header,
        field_type: item.annotation.field_type,
        bbox: [
          item.annotation.bbox.x1,
          item.annotation.bbox.y1,
          item.annotation.bbox.x2,
          item.annotation.bbox.y2
        ],
        page: item.annotation.page,
        scale: item.annotation.scale,
        required: item.annotation.required,
        metadata: item.annotation.metadata,
        created_at: item.annotation.created_at || new Date().toISOString()
      }));

      setAllMappings(transformedMappings);


      const grouped = transformedMappings.reduce((acc, mapping) => {
        const processId = mapping.process;
        if (!acc[processId]) {
          acc[processId] = [];
        }
        acc[processId].push(mapping);
        return acc;
      }, {});

      setGroupedMappings(grouped);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching mappings:', error);
      setError('Failed to load mappings');
      setLoading(false);
    }
  };

  const selectProcess = async (processId) => {
    try {
      setSelectedProcess(processId);
      

      const response = await fetch('/api/get-pdf-process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ process_id: processId })
      });

      if (response.ok) {
        const processData = await response.json();
        setPdfPath(processData.data.pdf_path);
        setCurrentPage(1);
      }
    } catch (error) {
      console.error('Error fetching PDF path:', error);
    }
  };

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
  };

  const getFieldsForCurrentPage = () => {
    if (!selectedProcess || !groupedMappings[selectedProcess]) return [];
    return groupedMappings[selectedProcess].filter(mapping => mapping.page === currentPage);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading all markings...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-xl mb-4">⚠️ Error</div>
          <p className="text-gray-600">{error}</p>
          <button 
            onClick={fetchAllMappings}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">All Field Markings</h1>
          <p className="text-gray-600">View all your PDF field mappings organized by document</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Documents</h2>
              
              {Object.keys(groupedMappings).length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-gray-400 text-4xl mb-4">📄</div>
                  <p className="text-gray-500">No field mappings found</p>
                  <p className="text-sm text-gray-400 mt-2">Create some field mappings first</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {Object.entries(groupedMappings).map(([processId, mappings]) => (
                    <div
                      key={processId}
                      onClick={() => selectProcess(processId)}
                      className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        selectedProcess === processId
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="font-medium text-gray-800">Process {processId}</h3>
                          <p className="text-sm text-gray-500">{mappings.length} fields mapped</p>
                        </div>
                        <div className="text-blue-600">
                          {selectedProcess === processId ? '📖' : '📄'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>


          <div className="lg:col-span-2">
            {selectedProcess ? (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold text-gray-800">
                    Process {selectedProcess} - Field Mappings
                  </h2>
                  {numPages && (
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                        disabled={currentPage <= 1}
                        className="px-3 py-1 bg-gray-200 text-gray-700 rounded disabled:opacity-50"
                      >
                        ←
                      </button>
                      <span className="text-sm text-gray-600">
                        Page {currentPage} of {numPages}
                      </span>
                      <button
                        onClick={() => setCurrentPage(Math.min(numPages, currentPage + 1))}
                        disabled={currentPage >= numPages}
                        className="px-3 py-1 bg-gray-200 text-gray-700 rounded disabled:opacity-50"
                      >
                        →
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

                  {pdfPath && (
                    <div className="border rounded-lg p-4 bg-gray-50">
                      <h3 className="font-medium text-gray-800 mb-3">PDF Preview</h3>
                      <div className="relative">
                        <Document
                          file={pdfPath}
                          onLoadSuccess={onDocumentLoadSuccess}
                          loading={
                            <div className="flex items-center justify-center h-96">
                              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                            </div>
                          }
                        >
                          <Page
                            pageNumber={currentPage}
                            scale={0.8}
                            loading={
                              <div className="flex items-center justify-center h-96">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                              </div>
                            }
                          />
                        </Document>
                      </div>
                    </div>
                  )}


                  <div className="border rounded-lg p-4 bg-gray-50">
                    <h3 className="font-medium text-gray-800 mb-3">
                      Fields on Page {currentPage}
                    </h3>
                    
                    {getFieldsForCurrentPage().length === 0 ? (
                      <div className="text-center py-8">
                        <div className="text-gray-400 text-2xl mb-2">📝</div>
                        <p className="text-gray-500">No fields on this page</p>
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-96 overflow-y-auto">
                        {getFieldsForCurrentPage().map((field, index) => (
                          <div
                            key={field.id}
                            className="p-3 bg-white rounded-lg border border-gray-200 hover:border-blue-300 transition-colors"
                          >
                            <div className="flex justify-between items-start mb-2">
                              <h4 className="font-medium text-gray-800">{field.field_name}</h4>
                              <span className={`px-2 py-1 text-xs rounded-full ${
                                field.required 
                                  ? 'bg-red-100 text-red-700' 
                                  : 'bg-gray-100 text-gray-600'
                              }`}>
                                {field.required ? 'Required' : 'Optional'}
                              </span>
                            </div>
                            
                            <div className="text-sm text-gray-600 space-y-1">
                              <p><span className="font-medium">Type:</span> {field.field_type}</p>
                              <p><span className="font-medium">Header:</span> {field.field_header}</p>
                              {field.metadata?.max_length > 0 && (
                                <p><span className="font-medium">Max Length:</span> {field.metadata.max_length}</p>
                              )}
                              <p><span className="font-medium">Position:</span> 
                                [{field.bbox[0]}, {field.bbox[1]}, {field.bbox[2]}, {field.bbox[3]}]
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>


                <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-blue-50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {groupedMappings[selectedProcess]?.length || 0}
                    </div>
                    <div className="text-sm text-blue-700">Total Fields</div>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {groupedMappings[selectedProcess]?.filter(f => f.required).length || 0}
                    </div>
                    <div className="text-sm text-green-700">Required</div>
                  </div>
                  <div className="bg-yellow-50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-yellow-600">
                      {groupedMappings[selectedProcess]?.filter(f => !f.required).length || 0}
                    </div>
                    <div className="text-sm text-yellow-700">Optional</div>
                  </div>
                  <div className="bg-purple-50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-purple-600">
                      {numPages || 0}
                    </div>
                    <div className="text-sm text-purple-700">Pages</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="text-center py-12">
                  <div className="text-gray-400 text-6xl mb-4">📋</div>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">Select a Document</h3>
                  <p className="text-gray-500">Choose a document from the left to view its field mappings</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
