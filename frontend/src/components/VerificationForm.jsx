import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, ShieldAlert, XCircle, RotateCcw, Save } from 'lucide-react';

export default function VerificationForm({
  formData,
  setFormData,
  selectedDocType,
  setSelectedDocType,
  onSubmit,
  onReset,
  isSubmitting
}) {
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Field validation logic
  const validateField = (name, value, docType) => {
    let error = '';

    if (!value && isFieldRequired(name, docType)) {
      return 'This field is required for the selected document type';
    }

    if (value) {
      if (name === 'aadhaarNumber' && docType === 'Aadhaar') {
        const cleanVal = value.replace(/\s+/g, '');
        if (!/^\d{12}$/.test(cleanVal)) {
          error = 'Aadhaar Number must be exactly 12 digits';
        }
      }

      if (name === 'panNumber' && docType === 'PAN') {
        if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/i.test(value)) {
          error = 'Invalid PAN format (Expected format: ABCDE1234F)';
        }
      }

      if (name === 'rationCardNumber' && docType === 'Ration Card') {
        if (value.length < 6 || value.length > 20) {
          error = 'Ration Card number should be between 6 and 20 characters';
        }
      }

      if (name === 'dob') {
        // Match DD/MM/YYYY or YYYY-MM-DD
        const dateRegex = /^(\d{2}\/\d{2}\/\d{4})|(\d{4}-\d{2}-\d{2})$/;
        if (!dateRegex.test(value)) {
          error = 'Use DD/MM/YYYY or YYYY-MM-DD format';
        }
      }
    }

    return error;
  };

  const isFieldRequired = (name, docType) => {
    if (name === 'fullName') return true;
    if (docType === 'Aadhaar') {
      return ['aadhaarNumber', 'dob', 'gender'].includes(name);
    }
    if (docType === 'PAN') {
      return ['panNumber', 'fathersName', 'dob'].includes(name);
    }
    if (docType === 'Ration Card') {
      return ['rationCardNumber', 'address'].includes(name);
    }
    return false;
  };

  // Run validation on field change or document type change
  useEffect(() => {
    const newErrors = {};
    Object.keys(formData).forEach((key) => {
      const err = validateField(key, formData[key], selectedDocType);
      if (err) newErrors[key] = err;
    });
    setErrors(newErrors);
  }, [formData, selectedDocType]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Mark all as touched
    const allTouched = {};
    Object.keys(formData).forEach((key) => {
      allTouched[key] = true;
    });
    setTouched(allTouched);

    // Final validation check
    const finalErrors = {};
    Object.keys(formData).forEach((key) => {
      const err = validateField(key, formData[key], selectedDocType);
      if (err) finalErrors[key] = err;
    });

    setErrors(finalErrors);

    if (Object.keys(finalErrors).length === 0) {
      onSubmit();
    } else {
      alert('Please fix the validation errors before submitting.');
    }
  };

  return (
    <div className="glass-panel p-8 rounded-3xl w-full flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-primary-500" />
          Verify Extracted Data
        </h2>
        <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">
          Confirm or manually correct the OCR-filled fields below.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* Document Type Selector (Synced) */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Verify ID Type
          </label>
          <select
            value={selectedDocType}
            onChange={(e) => setSelectedDocType(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 text-slate-800 dark:text-slate-100 font-semibold focus:ring-2 focus:ring-primary-500 outline-none transition-all cursor-pointer"
            id="form-doc-type-dropdown"
          >
            <option value="Aadhaar">Aadhaar Card (India)</option>
            <option value="PAN">PAN Card (India)</option>
            <option value="Ration Card">Ration Card (India)</option>
          </select>
        </div>

        {/* Full Name */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-slate-500 dark:text-slate-400 flex justify-between">
            <span>Full Name {isFieldRequired('fullName', selectedDocType) && '*'}</span>
          </label>
          <input
            type="text"
            name="fullName"
            value={formData.fullName || ''}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="John Doe"
            className={`w-full px-4 py-2.5 rounded-xl border bg-white/40 dark:bg-slate-900/40 text-slate-800 dark:text-slate-100 outline-none transition-all ${
              touched.fullName && errors.fullName
                ? 'border-rose-500 focus:ring-2 focus:ring-rose-500'
                : 'border-slate-200 dark:border-slate-800 focus:ring-2 focus:ring-primary-500'
            }`}
            id="field-full-name"
          />
          {touched.fullName && errors.fullName && (
            <span className="text-[10px] font-bold text-rose-500 flex items-center gap-1 mt-0.5">
              <ShieldAlert className="w-3.5 h-3.5" />
              {errors.fullName}
            </span>
          )}
        </div>

        {/* Date of Birth */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-slate-500 dark:text-slate-400 flex justify-between">
            <span>Date of Birth {isFieldRequired('dob', selectedDocType) && '*'}</span>
            <span className="text-[10px] font-normal text-slate-400">DD/MM/YYYY</span>
          </label>
          <input
            type="text"
            name="dob"
            value={formData.dob || ''}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="01/01/1990"
            className={`w-full px-4 py-2.5 rounded-xl border bg-white/40 dark:bg-slate-900/40 text-slate-800 dark:text-slate-100 outline-none transition-all ${
              touched.dob && errors.dob
                ? 'border-rose-500 focus:ring-2 focus:ring-rose-500'
                : 'border-slate-200 dark:border-slate-800 focus:ring-2 focus:ring-primary-500'
            }`}
            id="field-dob"
          />
          {touched.dob && errors.dob && (
            <span className="text-[10px] font-bold text-rose-500 flex items-center gap-1 mt-0.5">
              <ShieldAlert className="w-3.5 h-3.5" />
              {errors.dob}
            </span>
          )}
        </div>

        {/* Aadhaar Number (Only visible/highlighted for Aadhaar) */}
        {selectedDocType === 'Aadhaar' && (
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 flex justify-between">
              <span>Aadhaar Number *</span>
            </label>
            <input
              type="text"
              name="aadhaarNumber"
              value={formData.aadhaarNumber || ''}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="12-digit number"
              className={`w-full px-4 py-2.5 rounded-xl border bg-white/40 dark:bg-slate-900/40 text-slate-800 dark:text-slate-100 outline-none transition-all ${
                touched.aadhaarNumber && errors.aadhaarNumber
                  ? 'border-rose-500 focus:ring-2 focus:ring-rose-500'
                  : 'border-slate-200 dark:border-slate-800 focus:ring-2 focus:ring-primary-500'
              }`}
              id="field-aadhaar-number"
            />
            {touched.aadhaarNumber && errors.aadhaarNumber && (
              <span className="text-[10px] font-bold text-rose-500 flex items-center gap-1 mt-0.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                {errors.aadhaarNumber}
              </span>
            )}
          </div>
        )}

        {/* Gender (Only for Aadhaar) */}
        {selectedDocType === 'Aadhaar' && (
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Gender *
            </label>
            <select
              name="gender"
              value={formData.gender || ''}
              onChange={handleChange}
              onBlur={handleBlur}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-primary-500"
              id="field-gender"
            >
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Transgender">Transgender</option>
            </select>
          </div>
        )}

        {/* PAN Number (Only for PAN) */}
        {selectedDocType === 'PAN' && (
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 flex justify-between">
              <span>PAN Number *</span>
            </label>
            <input
              type="text"
              name="panNumber"
              value={formData.panNumber || ''}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="e.g. ABCDE1234F"
              className={`w-full px-4 py-2.5 rounded-xl border bg-white/40 dark:bg-slate-900/40 text-slate-800 dark:text-slate-100 outline-none transition-all ${
                touched.panNumber && errors.panNumber
                  ? 'border-rose-500 focus:ring-2 focus:ring-rose-500'
                  : 'border-slate-200 dark:border-slate-800 focus:ring-2 focus:ring-primary-500'
              }`}
              id="field-pan-number"
            />
            {touched.panNumber && errors.panNumber && (
              <span className="text-[10px] font-bold text-rose-500 flex items-center gap-1 mt-0.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                {errors.panNumber}
              </span>
            )}
          </div>
        )}

        {/* Father's Name (Only for PAN) */}
        {selectedDocType === 'PAN' && (
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Father's Name *
            </label>
            <input
              type="text"
              name="fathersName"
              value={formData.fathersName || ''}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="Father's Full Name"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-primary-500"
              id="field-fathers-name"
            />
          </div>
        )}

        {/* Ration Card Number (Only for Ration Card) */}
        {selectedDocType === 'Ration Card' && (
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Ration Card Number *
            </label>
            <input
              type="text"
              name="rationCardNumber"
              value={formData.rationCardNumber || ''}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="Alphanumeric card ID"
              className={`w-full px-4 py-2.5 rounded-xl border bg-white/40 dark:bg-slate-900/40 text-slate-800 dark:text-slate-100 outline-none transition-all ${
                touched.rationCardNumber && errors.rationCardNumber
                  ? 'border-rose-500 focus:ring-2 focus:ring-rose-500'
                  : 'border-slate-200 dark:border-slate-800 focus:ring-2 focus:ring-primary-500'
              }`}
              id="field-ration-card-number"
            />
            {touched.rationCardNumber && errors.rationCardNumber && (
              <span className="text-[10px] font-bold text-rose-500 flex items-center gap-1 mt-0.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                {errors.rationCardNumber}
              </span>
            )}
          </div>
        )}

        {/* Address */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Address {isFieldRequired('address', selectedDocType) && '*'}
          </label>
          <textarea
            name="address"
            value={formData.address || ''}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Full physical address"
            rows="3"
            className={`w-full px-4 py-2.5 rounded-xl border bg-white/40 dark:bg-slate-900/40 text-slate-800 dark:text-slate-100 outline-none transition-all resize-none ${
              touched.address && errors.address
                ? 'border-rose-500 focus:ring-2 focus:ring-rose-500'
                : 'border-slate-200 dark:border-slate-800 focus:ring-2 focus:ring-primary-500'
            }`}
            id="field-address"
          />
          {touched.address && errors.address && (
            <span className="text-[10px] font-bold text-rose-500 flex items-center gap-1 mt-0.5">
              <ShieldAlert className="w-3.5 h-3.5" />
              {errors.address}
            </span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3 mt-4">
          <button
            type="button"
            onClick={onReset}
            className="px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold transition-all flex items-center justify-center gap-1.5 text-xs cursor-pointer"
            id="form-reset-btn"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Form
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-3 rounded-xl bg-primary-500 hover:bg-primary-600 disabled:bg-primary-300 text-white font-bold transition-all flex items-center justify-center gap-1.5 text-xs shadow-md shadow-primary-500/10 cursor-pointer"
            id="form-submit-btn"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save & Verify
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
