import React, { useState } from 'react';
import { Search, Sparkles, Loader2, X } from 'lucide-react';
import { SearchIntent } from '../types';

interface SearchBarProps {
  onSearchIntent: (intentData: { intent: SearchIntent; rawQuery: string } | null) => void;
  activeSearchQuery: string | null;
  isLoading: boolean;
}

export function SearchBar({ onSearchIntent, activeSearchQuery, isLoading }: SearchBarProps) {
  const [query, setQuery] = useState('');

  const handleSearchSubmit = async (searchString: string) => {
    const trimmed = searchString.trim();
    if (!trimmed) return;

    try {
      const res = await fetch('/api/search-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed })
      });
      const data = await res.json();
      if (data.intent) {
        onSearchIntent({ intent: data.intent, rawQuery: trimmed });
      }
    } catch (e) {
      console.error("Search intent request failed:", e);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearchSubmit(query);
  };

  const handleClear = () => {
    setQuery('');
    onSearchIntent(null);
  };

  return (
    <div className="w-full relative">
      <form onSubmit={handleFormSubmit} className="relative w-full">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for products, brands and more..."
          className="w-full pl-10 pr-24 py-2.5 bg-gray-100/80 border border-transparent rounded-lg text-xs font-medium text-gray-900 outline-none focus:border-[#F13AB1]/40 focus:bg-white focus:ring-2 focus:ring-[#F13AB1]/10 transition-all placeholder:text-gray-400"
        />
        
        <div className="absolute left-3.5 top-3 text-gray-400">
          <Search className="w-4 h-4" />
        </div>

        <div className="absolute right-2 top-1.5 flex items-center gap-1">
          {activeSearchQuery && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-200/50 transition-colors"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="submit"
            disabled={isLoading || !query.trim()}
            className="px-3 py-1 bg-[#F13AB1] text-white text-[11px] font-bold rounded-md hover:brightness-105 active:scale-95 transition-all shadow-2xs disabled:opacity-50 flex items-center gap-1"
          >
            {isLoading ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <>
                <Sparkles className="w-3 h-3 fill-white" />
                <span>Search</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
