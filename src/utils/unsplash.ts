import { Product } from '../types';
import { PRODUCTS } from '../data/products';

// Curated pool of direct high-resolution fashion images hosted on Unsplash CDN
const UNSPLASH_FASHION_POOLS: Record<string, string[]> = {
  saree: [
    "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1610030469668-9654714f331f?auto=format&fit=crop&w=800&q=80"
  ],
  kurta_men: [
    "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1621786032758-11261a340bbf?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80"
  ],
  kurta_women: [
    "https://images.unsplash.com/photo-1583391733975-d14207908320?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80"
  ],
  lehenga: [
    "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80"
  ],
  shirt: [
    "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80"
  ],
  tshirt: [
    "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=800&q=80"
  ],
  dress: [
    "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=800&q=80"
  ],
  shoes: [
    "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1560343090-f0409e92791a?auto=format&fit=crop&w=800&q=80"
  ],
  jewelry: [
    "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80"
  ],
  dupatta: [
    "https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80"
  ]
};

export function getCuratedFashionImage(p: Product): string {
  const cat = (p.category || '').toLowerCase();
  const name = (p.name || '').toLowerCase();
  const gender = (p.gender || '').toLowerCase();

  // Numeric index based on product ID string
  const numHash = (p.id || '').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);

  let poolKey = 'tshirt';
  if (cat.includes('saree') || name.includes('saree')) poolKey = 'saree';
  else if (name.includes('lehenga')) poolKey = 'lehenga';
  else if (cat.includes('kurta') || name.includes('kurta') || name.includes('sherwani') || name.includes('anarkali')) {
    poolKey = gender === 'women' ? 'kurta_women' : 'kurta_men';
  } else if (cat.includes('shirt') || name.includes('shirt')) poolKey = 'shirt';
  else if (cat.includes('tshirt') || name.includes('t-shirt') || name.includes('tshirt')) poolKey = 'tshirt';
  else if (cat.includes('dress') || name.includes('dress') || name.includes('top')) poolKey = 'dress';
  else if (cat.includes('shoe') || cat.includes('footwear') || name.includes('sneaker') || name.includes('mojri')) poolKey = 'shoes';
  else if (cat.includes('accessory') || name.includes('jewel') || name.includes('pendant') || name.includes('watch')) poolKey = 'jewelry';
  else if (name.includes('shawl') || name.includes('dupatta')) poolKey = 'dupatta';

  const pool = UNSPLASH_FASHION_POOLS[poolKey] || UNSPLASH_FASHION_POOLS.tshirt;
  return pool[numHash % pool.length];
}

export function deriveImageSearchQuery(p: Product): string {
  if (p.image_search_query) return p.image_search_query;

  const cat = (p.category || '').toLowerCase();
  const name = (p.name || '').toLowerCase();

  if (cat.includes('saree') || name.includes('saree')) return 'wedding saree fashion';
  if (cat.includes('kurta') || name.includes('kurta')) return 'kurta ethnic wear';
  if (cat.includes('tshirt') || name.includes('t-shirt') || name.includes('tshirt')) return 'casual tshirt model';
  if (cat.includes('shirt') || name.includes('shirt')) return 'office dress shirt man';
  if (cat.includes('dress') || name.includes('dress')) return 'fashion dress woman';
  if (cat.includes('shoe') || cat.includes('footwear') || name.includes('sneaker')) return 'running sneakers';
  if (cat.includes('accessory') || name.includes('jewel') || name.includes('watch')) return 'ethnic jewelry';
  if (name.includes('lehenga')) return 'bridal lehenga';

  return `${cat} ${p.gender || ''} fashion`.trim();
}

const IMAGE_CACHE_PREFIX = 'unsplash_img_cache_v3_';

export async function fetchProductImage(product: Product): Promise<string> {
  const query = product.image_search_query || deriveImageSearchQuery(product);
  product.image_search_query = query;

  const cacheKey = `${IMAGE_CACHE_PREFIX}${product.id}`;

  // 1. Check localStorage cache first
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      product.image_url = cached;
      product.imageUrl = cached;
      return cached;
    }
  } catch (e) {
    // Ignore cache lookup error
  }

  // Guaranteed relevant fallback from curated Unsplash fashion pool
  let photoUrl = getCuratedFashionImage(product);

  try {
    // Attempt Unsplash public search API (will succeed if CORS/access works)
    const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=1&orientation=portrait`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const firstPhoto = data?.results?.[0]?.urls?.regular || data?.results?.[0]?.urls?.small;
      if (firstPhoto) {
        photoUrl = firstPhoto;
      }
    }
  } catch (err) {
    // Graceful fallback to curated Unsplash fashion photo
  }

  // Populate product object
  product.image_url = photoUrl;
  product.imageUrl = photoUrl;

  // Cache in localStorage
  try {
    localStorage.setItem(cacheKey, photoUrl);
  } catch (e) {
    // Ignore quota error
  }

  return photoUrl;
}

export async function loadCatalogImages(): Promise<void> {
  // Update all PRODUCTS in-place immediately with curated fashion images so rendering is instant and 100% matched
  PRODUCTS.forEach(p => {
    const photo = getCuratedFashionImage(p);
    p.image_url = photo;
    p.imageUrl = photo;
  });

  const batchSize = 10;
  for (let i = 0; i < PRODUCTS.length; i += batchSize) {
    const batch = PRODUCTS.slice(i, i + batchSize);
    await Promise.all(batch.map(product => fetchProductImage(product)));
  }
}

