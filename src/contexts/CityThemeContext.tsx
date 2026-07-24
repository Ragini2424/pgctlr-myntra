import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { FestivalItem, BannerCopyData } from '../types';
import { detectUserLocation } from '../utils/geolocation';

interface CityThemeContextType {
  city: string;
  state: string;
  festivals: FestivalItem[];
  bannerData: BannerCopyData | null;
  editorialError: string | null;
  userDeviceDate: string;
  isResolvingCity: boolean;
  isFetchingEditorial: boolean;
  isManualOverride: boolean;
  cityResolvedInfo: { cached?: boolean; fallbackUsed?: boolean } | null;
  setCityInput: (cityName: string) => Promise<void>;
  refreshEditorial: (cityName?: string, stateName?: string) => Promise<void>;
  autoDetectLocationNow: () => Promise<void>;
  resetToAutoDetect: () => Promise<void>;
}

const CityThemeContext = createContext<CityThemeContextType | undefined>(undefined);

// State-specific color palettes for dynamic theme accenting
export const STATE_ACCENTS: Record<string, { primary: string; secondary: string; bg: string }> = {
  'Bihar': { primary: '#D97706', secondary: '#B45309', bg: '#FFFBEB' }, // Warm Silk / Saffron
  'Uttar Pradesh': { primary: '#4338CA', secondary: '#3730A3', bg: '#EEF2FF' }, // Royal Navy Chikankari
  'Maharashtra': { primary: '#DC2626', secondary: '#991B1B', bg: '#FEF2F2' }, // Paithani Maroon
  'West Bengal': { primary: '#E11D48', secondary: '#BE123C', bg: '#FFF1F2' }, // Crimson Red & White
  'Rajasthan': { primary: '#EA580C', secondary: '#C2410C', bg: '#FFEDD5' }, // Bandhani Terracotta
  'Gujarat': { primary: '#059669', secondary: '#047857', bg: '#ECFDF5' }, // Festive Emerald
  'Tamil Nadu': { primary: '#7C3AED', secondary: '#6D28D9', bg: '#F5F3FF' }, // Temple Gold & Purple
  'Punjab': { primary: '#D97706', secondary: '#B45309', bg: '#FEF3C7' }, // Mustard Phulkari
  'Karnataka': { primary: '#2563EB', secondary: '#1D4ED8', bg: '#EFF6FF' }, // Royal Blue Silk
  'Kerala': { primary: '#65A30D', secondary: '#4D7C0F', bg: '#F7FEE7' }, // Kasavu Off-white & Gold
  'Telangana': { primary: '#9333EA', secondary: '#7E22CE', bg: '#FAF5FF' }, // Pochampally Ikat
  'Assam': { primary: '#0D9488', secondary: '#0F766E', bg: '#F0FDFA' }, // Muga Silk Teal
  'Delhi': { primary: '#2563EB', secondary: '#1E40AF', bg: '#EFF6FF' }, // Urban Chic
};

export function CityThemeProvider({ children }: { children: React.ReactNode }) {
  const [isManualOverride, setIsManualOverride] = useState<boolean>(() => {
    return localStorage.getItem('user_manual_override') === 'true';
  });

  const [city, setCity] = useState<string>(() => localStorage.getItem('user_city') || 'Patiala');
  const [state, setState] = useState<string>(() => localStorage.getItem('user_state') || 'Punjab');
  const [cityResolvedInfo, setCityResolvedInfo] = useState<{ cached?: boolean; fallbackUsed?: boolean } | null>({ cached: true, fallbackUsed: false });

  // Get current system date/time from user's device
  const getUserDateString = () => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const [userDeviceDate] = useState<string>(getUserDateString());
  const [festivals, setFestivals] = useState<FestivalItem[]>([]);
  const [bannerData, setBannerData] = useState<BannerCopyData | null>(null);
  const [editorialError, setEditorialError] = useState<string | null>(null);

  const [isResolvingCity, setIsResolvingCity] = useState<boolean>(false);
  const [isFetchingEditorial, setIsFetchingEditorial] = useState<boolean>(false);

  // Fetch live Gemini editorial context passing user's actual device date/time
  const refreshEditorial = useCallback(async (cityName?: string, stateName?: string) => {
    const targetCity = cityName || city;
    const targetState = stateName || state;

    try {
      setIsFetchingEditorial(true);
      setEditorialError(null);

      const currentDateFromDevice = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      const res = await fetch('/api/editorial-context', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city: targetCity,
          state: targetState,
          userDate: currentDateFromDevice
        })
      });

      if (!res.ok) {
        const errorJson = await res.json().catch(() => ({}));
        setEditorialError(errorJson.error || `HTTP ${res.status} Error`);
        setFestivals([]);
        setBannerData({
          headline: `${targetCity}'s Regional Edit`,
          subtext: `Curated festive wear for ${targetCity}, ${targetState}.`
        });
        return;
      }

      const data = await res.json();
      if (data) {
        setFestivals(data.festivals || []);
        setBannerData({
          headline: data.headline,
          subtext: data.subtext,
          cached: data.cached
        });
        setEditorialError(null);
      }
    } catch (e: any) {
      console.error("Failed to fetch editorial context:", e);
      setEditorialError(e?.message || "Failed to connect to API");
    } finally {
      setIsFetchingEditorial(false);
    }
  }, [city, state]);

  // Function to perform GPS / IP auto-detection
  const autoDetectLocationNow = useCallback(async () => {
    try {
      setIsResolvingCity(true);
      const loc = await detectUserLocation();
      if (loc.city && loc.state) {
        setCity(loc.city);
        setState(loc.state);
        localStorage.setItem('user_city', loc.city);
        localStorage.setItem('user_state', loc.state);
        await refreshEditorial(loc.city, loc.state);
      }
    } catch (err) {
      console.warn("Auto detect location failed:", err);
    } finally {
      setIsResolvingCity(false);
    }
  }, [refreshEditorial]);

  // Reset manual override and re-run auto-detect
  const resetToAutoDetect = useCallback(async () => {
    localStorage.removeItem('user_manual_override');
    setIsManualOverride(false);
    await autoDetectLocationNow();
  }, [autoDetectLocationNow]);

  // Trigger auto-detection on component mount UNLESS manual override is explicitly active
  useEffect(() => {
    const isOverride = localStorage.getItem('user_manual_override') === 'true';
    if (!isOverride) {
      autoDetectLocationNow();
    } else {
      refreshEditorial(city, state);
    }
  }, []);

  // Set city input with geocoding lookup (Manual Override)
  const setCityInput = async (cityName: string) => {
    const trimmed = cityName.trim();
    if (!trimmed) return;

    try {
      setIsResolvingCity(true);
      const res = await fetch('/api/resolve-city', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city: trimmed })
      });
      const data = await res.json();
      
      if (data.city && data.state) {
        setCity(data.city);
        setState(data.state);
        localStorage.setItem('user_city', data.city);
        localStorage.setItem('user_state', data.state);
        localStorage.setItem('user_manual_override', 'true');
        setIsManualOverride(true);
        setCityResolvedInfo({ cached: data.cached, fallbackUsed: data.fallbackUsed });
        
        await refreshEditorial(data.city, data.state);
      }
    } catch (e) {
      console.error("City resolution failed:", e);
    } finally {
      setIsResolvingCity(false);
    }
  };

  return (
    <CityThemeContext.Provider value={{
      city,
      state,
      festivals,
      bannerData,
      editorialError,
      userDeviceDate,
      isResolvingCity,
      isFetchingEditorial,
      isManualOverride,
      cityResolvedInfo,
      setCityInput,
      refreshEditorial,
      autoDetectLocationNow,
      resetToAutoDetect
    }}>
      {children}
    </CityThemeContext.Provider>
  );
}

export function useCityTheme() {
  const context = useContext(CityThemeContext);
  if (context === undefined) {
    throw new Error('useCityTheme must be used within a CityThemeProvider');
  }
  return context;
}
