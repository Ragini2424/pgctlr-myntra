import React from 'react';
import { SearchBar } from './SearchBar';
import { SearchIntent } from '../types';
import { User, Heart, ShoppingBag, MapPin } from 'lucide-react';
import { BharatModeToggle } from './bharat/BharatModeToggle';

interface NavbarProps {
  onSearchIntent: (result: { intent: SearchIntent; rawQuery: string } | null) => void;
  activeSearchQuery: string | null;
  isSearching: boolean;
  isBharatMode: boolean;
  onToggleBharatMode: (enabled: boolean) => void;
  onLogoClick: () => void;
  onCategoryClick?: (category: string) => void;
  city?: string;
  onChangeCityClick?: () => void;
}

export function Navbar({
  onSearchIntent,
  activeSearchQuery,
  isSearching,
  isBharatMode,
  onToggleBharatMode,
  onLogoClick,
  onCategoryClick,
  city,
  onChangeCityClick,
}: NavbarProps) {
  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-2xs transition-all">
      <div className="max-w-[1600px] mx-auto h-20 px-4 sm:px-8 flex items-center justify-between gap-4 lg:gap-8">
        
        {/* Left: Myntra Logo & Category Navigation Tabs */}
        <div className="flex items-center gap-6 lg:gap-10 shrink-0">
          
          {/* Myntra M Logo - Requirement 8: Logo always returns to homepage */}
          <div 
            onClick={onLogoClick}
            className="flex items-center gap-2 cursor-pointer group"
            title="Return to Myntra Homepage"
          >
            <div className="w-10 h-10 bg-gradient-to-tr from-[#F13AB1] via-[#FD913C] to-[#E72744] rounded-xl flex items-center justify-center shadow-md group-hover:scale-105 transition-transform shrink-0">
              <span className="text-white font-black text-2xl italic tracking-tighter">M</span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1">
                <span className="font-black text-lg text-[#29303E] tracking-tight">MYNTRA</span>
                {isBharatMode && (
                  <span className="bg-[#FD913C] text-white text-[9px] font-black px-1.5 py-0.2 rounded uppercase tracking-widest animate-fade-in">
                    BHARAT
                  </span>
                )}
              </div>
              <span className="text-[9px] font-bold text-gray-400">
                {isBharatMode ? 'Hyper-Local Experience' : 'Online Fashion Store'}
              </span>
            </div>
          </div>

          {/* Nav Categories */}
          <nav className="hidden lg:flex items-center gap-6 text-xs font-black tracking-wider text-[#29303E]">
            <button onClick={() => onCategoryClick ? onCategoryClick('Men') : onLogoClick()} className="hover:text-[#F13AB1] transition-colors uppercase py-2 cursor-pointer">MEN</button>
            <button onClick={() => onCategoryClick ? onCategoryClick('Women') : onLogoClick()} className="hover:text-[#F13AB1] transition-colors uppercase py-2 cursor-pointer">WOMEN</button>
            <button onClick={() => onCategoryClick ? onCategoryClick('Kids') : onLogoClick()} className="hover:text-[#F13AB1] transition-colors uppercase py-2 cursor-pointer">KIDS</button>
            <button onClick={() => onCategoryClick ? onCategoryClick('Home') : onLogoClick()} className="hover:text-[#F13AB1] transition-colors uppercase py-2 cursor-pointer">HOME</button>
            <button onClick={() => onCategoryClick ? onCategoryClick('Beauty') : onLogoClick()} className="hover:text-[#F13AB1] transition-colors uppercase py-2 cursor-pointer">BEAUTY</button>
            <button onClick={() => onCategoryClick ? onCategoryClick('Genz') : onLogoClick()} className="hover:text-[#F13AB1] transition-colors uppercase py-2 cursor-pointer">GENZ</button>
          </nav>

        </div>

        {/* Center: Search Bar */}
        <div className="hidden md:block flex-1 max-w-xl mx-2">
          <SearchBar 
            onSearchIntent={onSearchIntent}
            activeSearchQuery={activeSearchQuery}
            isLoading={isSearching}
          />
        </div>

        {/* Right: Bharat Mode Toggle & Action Icons */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          
          {/* Active City Location Badge in Top Right Navbar Header */}
          {isBharatMode && city && (
            <button
              onClick={onChangeCityClick}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-50 to-orange-50 hover:from-amber-100 hover:to-orange-100 text-[#29303E] border border-[#FD913C]/40 rounded-full text-xs font-bold transition-all cursor-pointer shadow-2xs group"
              title="Click to change city"
            >
              <MapPin className="w-3.5 h-3.5 text-[#FD913C] shrink-0 group-hover:scale-110 transition-transform" />
              <span className="truncate max-w-[90px] sm:max-w-[130px] font-black text-[#29303E]">{city}</span>
              <span className="text-[10px] text-[#FD913C] font-extrabold uppercase bg-white px-1.5 py-0.5 rounded-md border border-[#FD913C]/30 shadow-2xs">Change</span>
            </button>
          )}

          {/* Requirement 1: BHARAT MODE TOGGLE in top-right of navbar */}
          <BharatModeToggle 
            isBharatMode={isBharatMode}
            onToggle={onToggleBharatMode}
          />

          <div className="h-6 w-px bg-gray-200 hidden sm:block"></div>

          {/* Action Icons */}
          <div className="flex items-center gap-4 sm:gap-5 text-gray-700">
            <div className="flex flex-col items-center gap-0.5 cursor-pointer hover:text-[#F13AB1] transition-colors group">
              <User className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-bold hidden sm:inline">Profile</span>
            </div>

            <div className="flex flex-col items-center gap-0.5 cursor-pointer hover:text-[#F13AB1] transition-colors group">
              <Heart className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-bold hidden sm:inline">Wishlist</span>
            </div>

            <div className="flex flex-col items-center gap-0.5 cursor-pointer hover:text-[#F13AB1] transition-colors group relative">
              <ShoppingBag className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-bold hidden sm:inline">Bag</span>
              <span className="absolute -top-1 -right-1 bg-[#F13AB1] text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                2
              </span>
            </div>
          </div>

        </div>

      </div>

      {/* Mobile Search Input */}
      <div className="md:hidden px-4 pb-3 pt-1 border-t border-gray-100">
        <SearchBar 
          onSearchIntent={onSearchIntent}
          activeSearchQuery={activeSearchQuery}
          isLoading={isSearching}
        />
      </div>
    </header>
  );
}

