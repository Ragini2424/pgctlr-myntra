export type CategoryType = 
  | 'tshirt' 
  | 'shirt' 
  | 'kurta' 
  | 'dress' 
  | 'shoe' 
  | 'accessory' 
  | 'saree' 
  | 'ethnic wear' 
  | 'western wear' 
  | 'footwear' 
  | 'accessories';

export type OccasionType = 'festival' | 'wedding' | 'daily' | 'office' | 'casual';
export type GenderType = 'men' | 'women' | 'unisex' | 'kids';

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: CategoryType | string;
  price: number;
  mrp: number;
  discount_percent: number;
  image_url: string;
  imageUrl?: string; // alias for backward compatibility
  rating: number;
  review_count: number;
  reviewCount?: string | number; // alias for backward compatibility
  
  // BHARAT MODE FIELDS
  occasion: OccasionType | string;
  region_relevance: string[]; // e.g. ["Bihar", "UP", "Jharkhand"]
  city_trend_score: Record<string, number>; // e.g. { "Patna": 85, "Coimbatore": 45, ... }
  festival_relevance: string[]; // e.g. ["Chhath Puja", "Makar Sankranti"]

  // Backward compatibility fields
  color?: string;
  gender?: GenderType | string;
  styleTags?: string[];
  local_purchase_count?: number;
  local_trending_tag?: string;
  isAd?: boolean;
  image_search_query?: string;
}

export interface CityStateResult {
  city: string;
  state: string;
  cached?: boolean;
  fallbackUsed?: boolean;
}

export interface FestivalItem {
  name: string;
  dateRange: string;
  culturalNote: string;
}

export interface EditorialContextData {
  festivals: FestivalItem[];
  headline: string;
  subtext: string;
  userDate?: string;
  cached?: boolean;
  error?: string;
}

export interface FestivalData {
  festivals?: FestivalItem[];
  festival?: string;
  dateRange?: string;
  culturalNote?: string;
  cached?: boolean;
}

export interface BannerCopyData {
  headline: string;
  subtext: string;
  cached?: boolean;
}

export interface SearchIntent {
  category?: CategoryType | string | null;
  occasion?: OccasionType | string | null;
  price_range?: {
    min?: number;
    max?: number;
  } | null;
  gender?: GenderType | string | null;
  keywords?: string[];
  rawQuery?: string;
}
