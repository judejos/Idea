import React, { useState, useEffect } from 'react';
import ThemeToggle from './components/ThemeToggle';
import DocumentUploader from './components/DocumentUploader';
import VerificationForm from './components/VerificationForm';
import HistoryList from './components/HistoryList';
import { ShieldCheck, Database, Award, Info, Sparkles, CheckCircle2, AlertTriangle } from 'lucide-react';

const API_BASE_URL = 'http://localhost:5000/api/documents';

export default function App() {
  // OCR states
  const [selectedDocType, setSelectedDocType] = useState('Auto-Detect');
  const [isLoading, setIsLoading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState('');
  const [ocrConfidence, setOcrConfidence] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [backendImageBase64, setBackendImageBase64] = useState('');

  // Form states
  const [formData, setFormData] = useState({
    fullName: '',
    dob: '',
    gender: '',
    aadhaarNumber: '',
    panNumber: '',
    fathersName: '',
    rationCardNumber: '',
    address: ''
  });
  
  // Extract tracking
  const [extractedDataSnapshot, setExtractedDataSnapshot] = useState({});

  // History/Logs states
  const [logs, setLogs] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Notification banners
  const [notification, setNotification] = useState(null);

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 6000);
  };

  // Fetch saved verification documents
  const fetchLogs = async () => {
    try {
      const res = await fetch(API_BASE_URL);
      const result = await res.json();
      if (result.success) {
        setLogs(result.data);
      }
    } catch (err) {
      console.error('Error fetching verification logs:', err);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  // Upload trigger
  const handleUpload = async (file) => {
    setIsLoading(true);
    setOcrConfidence(null);
    setOcrProgress('Uploading file...');

    const uploadData = new FormData();
    uploadData.append('image', file);
    uploadData.append('documentType', selectedDocType);

    try {
      setOcrProgress('Running Sharp preprocessing...');
      // Simple artificial delay to demonstrate stages to user
      await new Promise(r => setTimeout(r, 600));
      
      setOcrProgress('Executing Tesseract.js OCR character extraction...');
      
      const res = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        body: uploadData
      });

      const result = await res.json();
      
      if (!res.ok || !result.success) {
        throw new Error(result.error || 'Failed to extract text from document');
      }

      const { data } = result;
      
      // Auto-detect sync if selected
      if (selectedDocType === 'Auto-Detect') {
        setSelectedDocType(data.documentType);
      }

      // Populate extracted fields into form
      const ext = data.extractedData;
      setFormData({
        fullName: ext.name || '',
        dob: ext.dob || '',
        gender: ext.gender || '',
        aadhaarNumber: ext.aadhaarNumber || '',
        panNumber: ext.panNumber || '',
        fathersName: ext.fathersName || '',
        rationCardNumber: ext.rationCardNumber || '',
        address: ext.address || ''
      });

      setExtractedDataSnapshot(ext);
      setOcrConfidence(data.confidence);
      setBackendImageBase64(data.imageUrl); // Store base64 URL returned by backend
      
      showNotification('success', `OCR extraction complete! Document identified as ${data.documentType}.`);

    } catch (err) {
      console.error('Upload handling error:', err);
      showNotification('error', err.message || 'An error occurred during OCR scanning.');
      setPreviewUrl('');
    } finally {
      setIsLoading(false);
      setOcrProgress('');
    }
  };

  // Submit/Save verified details trigger
  const handleVerifySubmit = async () => {
    setIsSubmitting(true);
    try {
      // Validate that we have an image
      const imagePayload = backendImageBase64 || previewUrl;
      if (!imagePayload) {
        showNotification('error', 'Please upload a document scan first.');
        setIsSubmitting(false);
        return;
      }

      const payload = {
        imageUrl: imagePayload,
        documentType: selectedDocType === 'Auto-Detect' ? 'Aadhaar' : selectedDocType, // Fallback
        extractedData: extractedDataSnapshot,
        verifiedData: formData,
        extractionStatus: 'success'
      };

      const res = await fetch(`${API_BASE_URL}/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.error || 'Database save failed');
      }

      showNotification('success', 'Document verification saved successfully to MongoDB!');
      handleReset();
      fetchLogs(); // Refresh history log drawer

    } catch (err) {
      console.error('Saving verified document error:', err);
      showNotification('error', err.message || 'Failed to submit verification details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form trigger
  const handleReset = () => {
    setPreviewUrl('');
    setBackendImageBase64('');
    setOcrConfidence(null);
    setFormData({
      fullName: '',
      dob: '',
      gender: '',
      aadhaarNumber: '',
      panNumber: '',
      fathersName: '',
      rationCardNumber: '',
      address: ''
    });
    setExtractedDataSnapshot({});
    // Re-default to Auto-Detect
    setSelectedDocType('Auto-Detect');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300 relative overflow-hidden pb-12">
      
      {/* Absolute Decorative Glow Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-primary-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Header section */}
      <header className="glass-panel sticky top-0 z-40 w-full border-b border-slate-200/40 dark:border-slate-800/40 py-4 px-6 md:px-12 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-tr from-primary-500 to-indigo-600 rounded-xl text-white shadow-md shadow-primary-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight font-sans text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                GovID <span className="text-primary-500 dark:text-primary-400">Extractor</span>
              </h1>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold tracking-wide uppercase">
                Secure OCR & Verification Engine
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 border border-slate-200/50 dark:border-slate-800/50 px-3 py-1.5 rounded-full bg-white/30 dark:bg-slate-900/30">
              <Database className="w-3.5 h-3.5 text-slate-400" />
              Connected: Local DB
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Grid Dashboard */}
      <main className="max-w-7xl mx-auto px-4 md:px-8 mt-8 flex flex-col gap-8">
        
        {/* Notification Toast */}
        {notification && (
          <div className={`p-4 rounded-2xl flex items-center gap-3 shadow-lg max-w-2xl mx-auto border transition-all animate-float ${
            notification.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-900/30 dark:text-emerald-300'
              : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/20 dark:border-rose-900/30 dark:text-rose-300'
          }`} id="notification-banner">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
            )}
            <p className="text-xs font-semibold leading-relaxed">{notification.message}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column (Upload Zone & History List) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <DocumentUploader
              onUploadSuccess={handleUpload}
              isLoading={isLoading}
              ocrProgress={ocrProgress}
              ocrConfidence={ocrConfidence}
              previewUrl={previewUrl}
              setPreviewUrl={setPreviewUrl}
              selectedDocType={selectedDocType}
              setSelectedDocType={setSelectedDocType}
            />

            <HistoryList
              documents={logs}
              onRefresh={fetchLogs}
            />
          </div>

          {/* Right Column (Verification Form) */}
          <div className="lg:col-span-7">
            <VerificationForm
              formData={formData}
              setFormData={setFormData}
              selectedDocType={selectedDocType}
              setSelectedDocType={setSelectedDocType}
              onSubmit={handleVerifySubmit}
              onReset={handleReset}
              isSubmitting={isSubmitting}
            />
          </div>
        </div>

      </main>
    </div>
  );
}
