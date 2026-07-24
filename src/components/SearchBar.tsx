import React, { useState, useEffect, useRef } from 'react';
import { Search, Sparkles, Loader2, X, Mic, MicOff, Languages, AlertCircle, Volume2 } from 'lucide-react';
import { SearchIntent } from '../types';

interface SearchBarProps {
  onSearchIntent: (intentData: { intent: SearchIntent; rawQuery: string } | null) => void;
  activeSearchQuery: string | null;
  isLoading: boolean;
  isBharatMode?: boolean;
}

type SupportedLang = 'hi-IN' | 'pa-IN' | 'bn-IN' | 'ta-IN' | 'te-IN' | 'mr-IN' | 'gu-IN' | 'en-IN';

const LANGUAGES: { code: SupportedLang; label: string; short: string }[] = [
  { code: 'hi-IN', label: 'हिंदी (Hindi)', short: 'HI' },
  { code: 'pa-IN', label: 'ਪੰਜਾਬੀ (Punjabi)', short: 'PA' },
  { code: 'en-IN', label: 'English', short: 'EN' },
  { code: 'bn-IN', label: 'বাংলা (Bengali)', short: 'BN' },
  { code: 'ta-IN', label: 'தமிழ் (Tamil)', short: 'TA' },
  { code: 'te-IN', label: 'తెలుగు (Telugu)', short: 'TE' },
  { code: 'mr-IN', label: 'मराठी (Marathi)', short: 'MR' },
  { code: 'gu-IN', label: 'ગુજરાતી (Gujarati)', short: 'GU' },
];

export function SearchBar({ onSearchIntent, activeSearchQuery, isLoading, isBharatMode = false }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [selectedLang, setSelectedLang] = useState<SupportedLang>('hi-IN');
  const [isListening, setIsListening] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);

  const recognitionRef = useRef<any>(null);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close lang menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target as Node)) {
        setIsLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentLangObj = LANGUAGES.find(l => l.code === selectedLang) || LANGUAGES[0];

  // Adjust language default based on Bharat Mode if user hasn't explicitly chosen
  useEffect(() => {
    if (isBharatMode) {
      setSelectedLang((prev) => (prev === 'en-IN' ? 'hi-IN' : prev));
    }
  }, [isBharatMode]);

  // Stop recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
    };
  }, []);

  const handleSearchSubmit = async (searchString: string) => {
    const trimmed = searchString.trim();
    if (!trimmed) {
      onSearchIntent(null);
      return;
    }

    try {
      setIsSubmitting(true);
      setSearchError(null);

      const res = await fetch('/api/search-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed })
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      if (data.intent) {
        onSearchIntent({ intent: data.intent, rawQuery: trimmed });
      } else {
        setSearchError('Could not process search query. Showing matching items.');
        onSearchIntent({
          intent: { category: 'ethnic wear', keywords: [trimmed] },
          rawQuery: trimmed
        });
      }
    } catch (e: any) {
      console.error("Search intent request failed:", e);
      setSearchError('Using quick match filter.');
      onSearchIntent({
        intent: { category: 'ethnic wear', keywords: [trimmed] },
        rawQuery: trimmed
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearchSubmit(query);
  };

  const handleClear = () => {
    setQuery('');
    setSearchError(null);
    setVoiceNote(null);
    onSearchIntent(null);
  };

  // Toggle voice listening
  const toggleVoiceSearch = () => {
    if (isListening) {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
      setIsListening(false);
      setVoiceNote(null);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.error("SpeechRecognition API not available in window");
      setVoiceNote('Voice search is not supported in this browser. Please type your query.');
      return;
    }

    try {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = selectedLang;

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceNote(`Listening in ${LANGUAGES.find(l => l.code === selectedLang)?.short}... Speak now!`);
        setSearchError(null);
      };

      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setQuery(transcript);
        if (event.results[0].isFinal) {
          setIsListening(false);
          setVoiceNote(null);
          handleSearchSubmit(transcript);
        }
      };

      recognition.onerror = (event: any) => {
        console.error("Voice search error logged:", event.error);
        setIsListening(false);

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceNote('Mic permission denied — tap mic to retry');
        } else if (event.error === 'no-speech') {
          setVoiceNote('No speech detected — speak clearly and tap mic again');
        } else {
          setVoiceNote(`Voice error (${event.error}) — tap mic to retry`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err: any) {
      console.error("Voice search start exception:", err);
      setIsListening(false);
      setVoiceNote('Could not access microphone — tap to retry');
    }
  };

  return (
    <div className="w-full relative">
      <form onSubmit={handleFormSubmit} className="relative w-full flex items-center z-10">
        
        {/* Search Input Box - Authentic Myntra Style */}
        <div 
          onClick={() => inputRef.current?.focus()}
          className="relative flex-1 flex items-center bg-[#f5f5f6] hover:bg-[#ebebeb] focus-within:bg-white border border-transparent focus-within:border-gray-300 focus-within:ring-2 focus-within:ring-[#F13AB1]/10 rounded-md transition-all cursor-text py-0.5"
        >
          
          {/* Clickable Search Icon on Left */}
          <button 
            type="submit"
            title="Click to search"
            className="p-2.5 text-gray-400 hover:text-[#F13AB1] transition-colors cursor-pointer shrink-0 z-10"
          >
            {isSubmitting || isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#F13AB1]" />
            ) : (
              <Search className="w-4 h-4" />
            )}
          </button>

          <input
            ref={inputRef}
            id="header-search-input"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (searchError) setSearchError(null);
              if (voiceNote) setVoiceNote(null);
            }}
            placeholder={isListening ? `Listening in ${currentLangObj.short}... speak now` : "Search for products, brands and more"}
            className="w-full py-2 pr-28 bg-transparent text-xs text-[#282c3f] font-normal outline-none placeholder:text-gray-400 cursor-text relative z-0"
          />

          {/* Right Controls inside Input Box */}
          <div className="absolute right-2 flex items-center gap-1.5 z-10 pointer-events-auto">
            
            {/* Clear button */}
            {(activeSearchQuery || query) && (
              <button
                type="button"
                id="header-search-clear"
                onClick={(e) => {
                  e.stopPropagation();
                  handleClear();
                }}
                className="p-1 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-200 transition-colors cursor-pointer"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Compact Icon-Only Language Toggle */}
            <div className="relative flex items-center" ref={langMenuRef}>
              <button
                type="button"
                id="header-lang-button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsLangMenuOpen(!isLangMenuOpen);
                }}
                className={`p-1.5 rounded-md border transition-all cursor-pointer ${
                  isLangMenuOpen
                    ? 'bg-rose-50 text-[#F13AB1] border-[#F13AB1]/40 shadow-xs'
                    : 'bg-white text-gray-500 border-gray-200 hover:text-[#F13AB1] hover:border-gray-300'
                }`}
                title={`Speech Language: ${currentLangObj.label}`}
              >
                <Languages className="w-3.5 h-3.5" />
              </button>

              {/* Language Selector Dropdown Popover */}
              {isLangMenuOpen && (
                <div 
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 top-full mt-2 w-44 bg-white border border-gray-200 rounded-xl shadow-xl z-50 py-1 text-left animate-fade-in"
                >
                  <div className="px-3 py-1.5 text-[10px] font-black text-gray-400 uppercase tracking-wider border-b border-gray-100">
                    Voice & Speech Language
                  </div>
                  <div className="max-h-48 overflow-y-auto">
                    {LANGUAGES.map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLang(l.code);
                          setIsLangMenuOpen(false);
                          if (isListening) toggleVoiceSearch();
                        }}
                        className={`w-full px-3 py-1.5 text-xs font-bold text-left flex items-center justify-between hover:bg-rose-50 hover:text-[#F13AB1] transition-colors cursor-pointer ${
                          selectedLang === l.code ? 'text-[#F13AB1] bg-rose-50/50 font-black' : 'text-gray-700'
                        }`}
                      >
                        <span>{l.label}</span>
                        {selectedLang === l.code && <span className="text-[10px] font-black text-[#F13AB1]">✓</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Mic Icon Button */}
            <button
              type="button"
              id="header-mic-button"
              onClick={(e) => {
                e.stopPropagation();
                toggleVoiceSearch();
              }}
              className={`p-1.5 rounded-md transition-all cursor-pointer relative border ${
                isListening
                  ? 'bg-[#F13AB1] text-white border-[#F13AB1] animate-pulse ring-2 ring-[#F13AB1]/30'
                  : 'bg-white text-[#F13AB1] border-rose-200 hover:bg-rose-50'
              }`}
              title={isListening ? 'Stop listening' : 'Voice search'}
            >
              {isListening ? <Volume2 className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>

          </div>
        </div>

      </form>

      {/* Subtle Inline Error / Voice Status Note */}
      {voiceNote && (
        <div className="mt-1 px-1 flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 animate-fade-in">
          <AlertCircle className="w-3 h-3 shrink-0" />
          <span>{voiceNote}</span>
          <button onClick={() => setVoiceNote(null)} className="text-gray-400 hover:text-gray-600 text-[10px] ml-auto underline">Dismiss</button>
        </div>
      )}

      {searchError && !voiceNote && (
        <div className="mt-1 px-1 flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 animate-fade-in">
          <AlertCircle className="w-3 h-3 shrink-0" />
          <span>{searchError}</span>
          <button onClick={() => setSearchError(null)} className="text-gray-400 hover:text-gray-600 text-[10px] ml-auto underline">Dismiss</button>
        </div>
      )}
    </div>
  );
}
