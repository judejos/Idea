import React, { useState } from 'react';
import { History, Eye, Calendar, Award, User, Tag, MapPin, X } from 'lucide-react';

export default function HistoryList({ documents, onRefresh }) {
  const [selectedDoc, setSelectedDoc] = useState(null);

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="glass-panel p-6 rounded-3xl w-full flex flex-col gap-5">
      <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 pb-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-primary-500" />
          <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
            Verification Logs
          </h2>
        </div>
        <button
          onClick={onRefresh}
          className="text-xs font-semibold text-primary-500 hover:text-primary-600 dark:text-primary-400 transition-colors"
        >
          Refresh Logs
        </button>
      </div>

      {documents.length === 0 ? (
        <div className="text-center py-8 text-xs text-slate-400 dark:text-slate-500">
          No verification records found. Upload an ID to begin!
        </div>
      ) : (
        <div className="flex flex-col gap-3.5 max-h-[420px] overflow-y-auto pr-1">
          {documents.map((doc) => {
            const docName = doc.verifiedData?.fullName || doc.extractedData?.fullName || 'N/A';
            const idNumber = doc.documentType === 'Aadhaar'
              ? (doc.verifiedData?.aadhaarNumber || 'N/A')
              : doc.documentType === 'PAN'
              ? (doc.verifiedData?.panNumber || 'N/A')
              : (doc.verifiedData?.rationCardNumber || 'N/A');

            return (
              <div
                key={doc._id}
                className="p-4 rounded-2xl bg-white/30 dark:bg-slate-900/30 border border-slate-200/50 dark:border-slate-800/50 hover:bg-white/60 dark:hover:bg-slate-900/60 transition-all flex items-center justify-between group"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold tracking-wide uppercase ${
                      doc.documentType === 'Aadhaar'
                        ? 'bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400'
                        : doc.documentType === 'PAN'
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'
                    }`}>
                      {doc.documentType}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                      {formatDate(doc.createdAt)}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1">
                    {docName}
                  </h4>
                  <p className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                    ID: {idNumber}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedDoc(doc)}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700/80 text-slate-600 dark:text-slate-300 transition-all opacity-80 group-hover:opacity-100"
                  title="View details"
                >
                  <Eye className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Details Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <Award className="w-4.5 h-4.5 text-primary-500" />
                Document Details ({selectedDoc.documentType})
              </h3>
              <button
                onClick={() => setSelectedDoc(null)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex flex-col md:flex-row gap-6">
              {/* Document Image stored as Base64 */}
              <div className="w-full md:w-1/2 flex flex-col gap-2">
                <h4 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                  Saved Image
                </h4>
                <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 flex items-center justify-center aspect-[4/3]">
                  <img
                    src={selectedDoc.imageUrl}
                    alt="Document Scan"
                    className="object-contain max-h-[220px]"
                  />
                </div>
              </div>

              {/* Document Data */}
              <div className="w-full md:w-1/2 flex flex-col gap-4">
                <h4 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                  Verified Values
                </h4>
                <div className="flex flex-col gap-3">
                  <div className="flex gap-2">
                    <User className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[10px] text-slate-400 dark:text-slate-500">Name</div>
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {selectedDoc.verifiedData?.fullName || 'N/A'}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Calendar className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[10px] text-slate-400 dark:text-slate-500">Date of Birth</div>
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {selectedDoc.verifiedData?.dob || 'N/A'}
                      </div>
                    </div>
                  </div>

                  {selectedDoc.documentType === 'Aadhaar' && (
                    <>
                      <div className="flex gap-2">
                        <Tag className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-[10px] text-slate-400 dark:text-slate-500">Aadhaar Number</div>
                          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 font-mono">
                            {selectedDoc.verifiedData?.aadhaarNumber || 'N/A'}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <User className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-[10px] text-slate-400 dark:text-slate-500">Gender</div>
                          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {selectedDoc.verifiedData?.gender || 'N/A'}
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {selectedDoc.documentType === 'PAN' && (
                    <>
                      <div className="flex gap-2">
                        <Tag className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-[10px] text-slate-400 dark:text-slate-500">PAN Number</div>
                          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 font-mono">
                            {selectedDoc.verifiedData?.panNumber || 'N/A'}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <User className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-[10px] text-slate-400 dark:text-slate-500">Father's Name</div>
                          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {selectedDoc.verifiedData?.fathersName || 'N/A'}
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {selectedDoc.documentType === 'Ration Card' && (
                    <div className="flex gap-2">
                      <Tag className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-[10px] text-slate-400 dark:text-slate-500">Ration Card Number</div>
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 font-mono">
                          {selectedDoc.verifiedData?.rationCardNumber || 'N/A'}
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedDoc.verifiedData?.address && (
                    <div className="flex gap-2">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-[10px] text-slate-400 dark:text-slate-500">Address</div>
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                          {selectedDoc.verifiedData?.address}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex justify-end bg-slate-50/50 dark:bg-slate-900/50">
              <button
                onClick={() => setSelectedDoc(null)}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-primary-500 hover:bg-primary-600 text-white shadow-md shadow-primary-500/10"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
