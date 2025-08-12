"use client";

import React, { useState, useCallback } from "react";
import {
  Upload,
  FileText,
  AlertCircle,
  CheckCircle,
  Download,
  Eye,
  Table,
} from "lucide-react";
import {
  extractPdf,
  type ExtractionResults,
  type MethodResult,
  type ExtractionMethod,
} from "@/lib/api";

const PdfExtractor = () => {
  const [file, setFile] = useState<File | null>(null);
  const [extractionMethod, setExtractionMethod] = useState<"both" | ExtractionMethod>("both");
  const [extractTables, setExtractTables] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ExtractionResults | null>(null);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<ExtractionMethod>("pymupdf");

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] || null;
    if (selectedFile && selectedFile.type === "application/pdf") {
      setFile(selectedFile);
      setError("");
      setResults(null);
    } else {
      setError("Please select a valid PDF file");
      setFile(null);
    }
  }, []);

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  }, []);

  const handleDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const droppedFile = event.dataTransfer.files?.[0] || null;
    if (droppedFile && droppedFile.type === "application/pdf") {
      setFile(droppedFile);
      setError("");
      setResults(null);
    } else {
      setError("Please drop a valid PDF file");
    }
  }, []);

  const onExtract = async () => {
    if (!file) {
      setError("Please select a PDF file first");
      return;
    }

    setLoading(true);
    setError("");
    setResults(null);

    try {
      const data = await extractPdf({
        file,
        method: extractionMethod,
        extractTables,
      });
      setResults(data);

      const successful = data.extraction_methods.find((m) => m.status === "success");
      if (successful && (successful.method === "pymupdf" || successful.method === "pdfplumber")) {
        setActiveTab(successful.method);
      }
    } catch (e: any) {
      setError(e?.message || "Failed to extract text from PDF");
    } finally {
      setLoading(false);
    }
  };

  const downloadResults = () => {
    if (!results) return;
    const dataStr = JSON.stringify(results, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${results.filename}_extraction_results.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const renderExtractionResults = (methodData: MethodResult) => {
    if (methodData.status !== "success") {
      return (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center text-red-600 mb-2">
            <AlertCircle className="w-5 h-5 mr-2" />
            <span className="font-medium">Extraction Failed</span>
          </div>
          <p className="text-red-700">{methodData.error}</p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center text-green-600 mb-2">
            <CheckCircle className="w-5 h-5 mr-2" />
            <span className="font-medium">Extraction Successful</span>
          </div>
          <div className="text-sm text-green-700">
            <p>Total Pages: {methodData.total_pages}</p>
            <p>Total Characters: {methodData.total_characters.toLocaleString()}</p>
            {!!methodData.total_tables && <p>Total Tables: {methodData.total_tables}</p>}
          </div>
        </div>

        <div className="space-y-3">
          {methodData.pages.map((page, index) => (
            <div key={index} className="border border-gray-200 rounded-lg">
              <div className="bg-gray-50 px-4 py-2 border-b border-gray-200">
                <h4 className="font-medium text-gray-800">
                  Page {page.page} ({page.char_count} characters)
                </h4>
              </div>
              <div className="p-4">
                <div className="bg-white border border-gray-200 rounded p-3 max-h-40 overflow-y-auto">
                  <pre className="text-sm text-gray-700 whitespace-pre-wrap font-mono">
                    {page.text || "No text content found on this page"}
                  </pre>
                </div>
              </div>
            </div>
          ))}
        </div>

        {!!methodData.tables?.length && (
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-gray-800 flex items-center">
              <Table className="w-5 h-5 mr-2" />
              Extracted Tables
            </h3>
            {methodData.tables.map((pageData, pageIndex) => (
              <div key={pageIndex} className="border border-gray-200 rounded-lg">
                <div className="bg-gray-50 px-4 py-2 border-b border-gray-200">
                  <h4 className="font-medium text-gray-800">
                    Page {pageData.page} ({pageData.table_count} tables)
                  </h4>
                </div>
                <div className="p-4 space-y-4">
                  {pageData.tables.map((table, tableIndex) => (
                    <div key={tableIndex} className="border border-gray-200 rounded">
                      <div className="bg-gray-100 px-3 py-2 text-sm font-medium text-gray-700">
                        Table {table.table_id} ({table.rows} rows × {table.columns} columns)
                      </div>
                      <div className="p-3 overflow-x-auto">
                        <table className="min-w-full text-sm">
                          <tbody>
                            {table.data.map((row, rowIndex) => (
                              <tr key={rowIndex} className={rowIndex === 0 ? "bg-gray-50" : ""}>
                                {row.map((cell, cellIndex) => (
                                  <td key={cellIndex} className="border border-gray-200 px-2 py-1">
                                    {cell || "—"}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg">
        <div className="border-b border-gray-200 px-6 py-4">
          <h1 className="text-2xl font-bold text-gray-800 flex items-center">
            <FileText className="w-8 h-8 mr-3 text-blue-600" />
            PDF Text Extractor
          </h1>
          <p className="text-gray-600 mt-2">
            Extract text from PDF documents using PyMuPDF and pdfplumber
          </p>
        </div>

        <div className="p-6">
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Upload PDF File
            </label>
            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                file ? "border-green-300 bg-green-50" : "border-gray-300 hover:border-gray-400"
              }`}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
            >
              <Upload className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-600 mb-2">
                Drag and drop your PDF file here, or{" "}
                <label className="text-blue-600 hover:text-blue-700 cursor-pointer underline">
                  browse
                  <input type="file" accept=".pdf" onChange={handleFileSelect} className="hidden" />
                </label>
              </p>
              {file && (
                <p className="text-green-600 font-medium">
                  Selected: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Extraction Method
              </label>
              <select
                value={extractionMethod}
                onChange={(e) => setExtractionMethod(e.target.value as any)}
                className="w-full px-3 text-black py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="both">Both (PyMuPDF + pdfplumber)</option>
                <option value="pymupdf">PyMuPDF Only</option>
                <option value="pdfplumber">pdfplumber Only</option>
              </select>
            </div>

            <div className="flex items-center">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={extractTables}
                  onChange={(e) => setExtractTables(e.target.checked)}
                  className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="text-sm font-medium text-gray-700">Extract Tables (pdfplumber)</span>
              </label>
            </div>
          </div>

          <button
            onClick={onExtract}
            disabled={!file || loading}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                Extracting...
              </>
            ) : (
              <>
                <Eye className="w-5 h-5 mr-2" />
                Extract Text
              </>
            )}
          </button>

          {!!error && (
            <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center text-red-600">
                <AlertCircle className="w-5 h-5 mr-2" />
                <span className="font-medium">Error</span>
              </div>
              <p className="text-red-700 mt-1">{error}</p>
            </div>
          )}

          {results && (
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-800">Extraction Results</h2>
                <button
                  onClick={downloadResults}
                  className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download JSON
                </button>
              </div>

              {results.extraction_methods.length > 1 && (
                <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
                  {results.extraction_methods.map((method) => (
                    <button
                      key={method.method}
                      onClick={() => setActiveTab(method.method as ExtractionMethod)}
                      className={`px-4 py-2 rounded-md transition-colors ${
                        activeTab === method.method
                          ? "bg-white text-blue-600 shadow-sm"
                          : "text-gray-600 hover:text-gray-800"
                      }`}
                    >
                      {method.method === "pymupdf" ? "PyMuPDF" : "pdfplumber"}
                      {method.status === "success" && (
                        <CheckCircle className="w-4 h-4 inline ml-1 text-green-500" />
                      )}
                      {method.status === "error" && (
                        <AlertCircle className="w-4 h-4 inline ml-1 text-red-500" />
                      )}
                    </button>
                  ))}
                </div>
              )}

              <div>
                {results.extraction_methods.map((method) => (
                  <div key={method.method} className={activeTab === method.method ? "block" : "hidden"}>
                    {renderExtractionResults(method)}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PdfExtractor;