import React, { useState } from 'react';
import { MapPin, ArrowRight, Loader2, X } from 'lucide-react';

interface BharatCityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCity: (cityName: string) => Promise<void>;
  initialCity?: string;
}

export function BharatCityModal({ isOpen, onClose, onSelectCity, initialCity = '' }: BharatCityModalProps) {
  const [inputVal, setInputVal] = useState(initialCity);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputVal.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a city name');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg(null);
      await onSelectCity(trimmed);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not resolve city. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xl w-full max-w-md p-6 sm:p-8 relative space-y-6">
        
        {/* Close button if user wants to dismiss */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 transition-colors"
          title="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="space-y-2 text-center">
          <div className="w-12 h-12 rounded-full bg-[#F13AB1]/10 text-[#F13AB1] mx-auto flex items-center justify-center shadow-inner">
            <MapPin className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-black text-[#29303E] tracking-tight">
            Select your city
          </h2>
          <p className="text-xs text-gray-500 font-medium">
            Discover hyper-local festive collections, cultural edits, and trending styles.
          </p>
        </div>

        {/* Single Input Form - Strict requirement: NO autocomplete, NO dropdown, NO popular cities list */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block">
              City Name
            </label>
            <div className="relative">
              <input
                type="text"
                value={inputVal}
                onChange={(e) => {
                  setInputVal(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Enter your city"
                autoFocus
                autoComplete="off"
                disabled={isSubmitting}
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-sm font-semibold text-gray-900 outline-none focus:border-[#F13AB1] focus:bg-white focus:ring-2 focus:ring-[#F13AB1]/10 transition-all placeholder:text-gray-400 placeholder:font-normal"
              />
              <MapPin className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5 pointer-events-none" />
            </div>
            {errorMsg && (
              <p className="text-xs font-semibold text-rose-600 mt-1">{errorMsg}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !inputVal.trim()}
            className="w-full py-3.5 px-6 bg-[#F13AB1] hover:brightness-105 active:scale-[0.99] text-white text-sm font-black rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Resolving location...</span>
              </>
            ) : (
              <>
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

      </div>
    </div>
  );
}
