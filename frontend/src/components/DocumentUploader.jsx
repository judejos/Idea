import React, { useState, useRef, useEffect } from 'react';
import { Upload, Camera, Image, Loader2, RefreshCw, X, ShieldAlert, Sparkles } from 'lucide-react';

export default function DocumentUploader({
  onUploadSuccess,
  isLoading,
  ocrProgress,
  ocrConfidence,
  previewUrl,
  setPreviewUrl,
  selectedDocType,
  setSelectedDocType
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null); // Native mobile camera input
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // File drop/selection handler
  const handleFile = (file) => {
    if (!file) return;
    
    // Type validation
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      alert('Only JPG, JPEG, and PNG images are allowed.');
      return;
    }

    // Size validation (5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('File size exceeds the 5MB limit.');
      return;
    }

    // Create local object URL for instant preview
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    // Call success/upload trigger
    onUploadSuccess(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const triggerMobileCamera = () => {
    cameraInputRef.current?.click();
  };

  // Open HTML5 live camera stream modal (Desktop / web fallback)
  const openWebcam = async () => {
    setIsCameraOpen(true);
    setCameraError('');
    try {
      const constraints = {
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error('Camera access error:', err);
      setCameraError('Unable to access camera. Please check permissions or upload from gallery.');
    }
  };

  // Close live camera
  const closeWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    streamRef.current = null;
    setIsCameraOpen(false);
  };

  // Capture frame from live video
  const captureFrame = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], `camera-capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
          handleFile(file);
          closeWebcam();
        }
      }, 'image/jpeg', 0.95);
    }
  };

  // Clean up camera on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* Configuration Card */}
      <div className="glass-panel p-5 rounded-2xl flex flex-col gap-3">
        <label className="text-sm font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase">
          Step 1: Select ID Document Type
        </label>
        <div className="relative">
          <select
            value={selectedDocType}
            onChange={(e) => setSelectedDocType(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 text-slate-800 dark:text-slate-100 font-medium focus:ring-2 focus:ring-primary-500 outline-none transition-all appearance-none cursor-pointer"
            id="doc-type-dropdown"
          >
            <option value="Auto-Detect">✨ Auto-Detect Document Type</option>
            <option value="Aadhaar">Aadhaar Card (India)</option>
            <option value="PAN">PAN Card (India)</option>
            <option value="Ration Card">Ration Card (India)</option>
          </select>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
            ▼
          </div>
        </div>
      </div>

      {/* Upload Zone Card */}
      <div
        className={`glass-panel p-8 rounded-3xl flex flex-col items-center justify-center border-2 border-dashed transition-all duration-300 relative min-h-[340px] ${
          isDragOver
            ? 'border-primary-500 bg-primary-50/10 dark:bg-primary-950/10 scale-[0.99] glow-primary'
            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        id="drag-drop-zone"
      >
        {/* Hidden inputs */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={(e) => handleFile(e.target.files?.[0])}
          accept="image/jpeg, image/png, image/jpg"
          className="hidden"
        />
        <input
          type="file"
          ref={cameraInputRef}
          onChange={(e) => handleFile(e.target.files?.[0])}
          accept="image/*"
          capture="environment"
          className="hidden"
        />

        {isLoading ? (
          /* Loading / Progress State */
          <div className="flex flex-col items-center text-center gap-4">
            <div className="relative flex items-center justify-center">
              <Loader2 className="w-14 h-14 text-primary-500 animate-spin" />
              <Sparkles className="w-6 h-6 text-indigo-400 absolute animate-pulse-slow" />
            </div>
            <div className="flex flex-col gap-1.5 max-w-[280px]">
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">
                Extracting details...
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {ocrProgress || 'Initializing OCR Engine. This might take a few seconds...'}
              </p>
            </div>
            {/* Simple Shimmer Progress Bar */}
            <div className="w-48 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden relative">
              <div className="absolute top-0 left-0 h-full w-1/3 bg-gradient-to-r from-primary-400 to-indigo-500 rounded-full animate-pulse-slow" style={{ animationDuration: '1.5s', width: '70%' }}></div>
            </div>
          </div>
        ) : previewUrl ? (
          /* Image Preview State */
          <div className="w-full flex flex-col items-center gap-4 relative">
            <button
              onClick={() => setPreviewUrl('')}
              className="absolute -top-4 -right-4 p-1.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white shadow-lg transition-transform hover:scale-105"
              title="Remove image"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md max-h-[220px] max-w-full flex items-center justify-center bg-slate-100 dark:bg-slate-900">
              <img
                src={previewUrl}
                alt="Document Preview"
                className="object-contain max-h-[220px] w-full"
              />
            </div>
            <div className="flex items-center justify-between w-full mt-2 px-1">
              <button
                onClick={triggerFileSelect}
                className="flex items-center gap-1.5 text-xs font-semibold text-primary-500 hover:text-primary-600 dark:text-primary-400 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Change Image
              </button>

              {ocrConfidence !== null && (
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-900/30">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                  Confidence: {ocrConfidence}%
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Empty / Prompt State */
          <div className="flex flex-col items-center text-center gap-5">
            <div className="p-4.5 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-500 transition-transform duration-300 hover:scale-105">
              <Upload className="w-10 h-10 text-primary-500 dark:text-primary-400" />
            </div>

            <div className="flex flex-col gap-1">
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                Drag and drop your document image here
              </h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                Supports JPEG, JPG, and PNG (Max 5MB)
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 justify-center mt-2">
              <button
                onClick={triggerFileSelect}
                className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-all flex items-center gap-1.5 shadow-sm"
              >
                <Image className="w-4 h-4" />
                Browse Gallery
              </button>

              {/* Native Camera input triggers directly on Mobile, webcam triggers on Desktop */}
              <button
                onClick={() => {
                  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
                  if (isMobile) {
                    triggerMobileCamera();
                  } else {
                    openWebcam();
                  }
                }}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-primary-500 hover:bg-primary-600 text-white transition-all flex items-center gap-1.5 shadow-md shadow-primary-500/10"
              >
                <Camera className="w-4 h-4" />
                Capture Image
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Web Camera Modal (Desktop Fallback) */}
      {isCameraOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <Camera className="w-4.5 h-4.5 text-primary-500" />
                Scan ID Document
              </h3>
              <button
                onClick={closeWebcam}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative aspect-video bg-slate-950 flex items-center justify-center overflow-hidden">
              {cameraError ? (
                <div className="flex flex-col items-center text-center p-6 gap-3">
                  <ShieldAlert className="w-12 h-12 text-rose-500" />
                  <p className="text-xs font-semibold text-slate-300 max-w-xs">{cameraError}</p>
                </div>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                  />
                  {/* Visual Overlay Box for alignment */}
                  <div className="absolute inset-8 border border-dashed border-white/60 rounded-xl pointer-events-none flex items-center justify-center">
                    <span className="text-[10px] font-semibold text-white/50 tracking-wider uppercase">
                      Align document card here
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2 bg-slate-50/50 dark:bg-slate-900/50">
              <button
                onClick={closeWebcam}
                className="px-4 py-2 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              {!cameraError && (
                <button
                  onClick={captureFrame}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-primary-500 hover:bg-primary-600 text-white shadow-md shadow-primary-500/10"
                >
                  Capture Photo
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
