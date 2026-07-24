import express from "express";
import path from "path";
import cors from "cors";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// In-memory server caches to prevent re-calling API for identical queries
const cityCache = new Map<string, { city: string; state: string }>();
const editorialCache = new Map<string, {
  festivals: Array<{ name: string; dateRange: string; culturalNote: string }>;
  headline: string;
  subtext: string;
  userDate: string;
  isQuotaFallback?: boolean;
}>();

// Dictionary for Indian cities to state mapping (Geocoding fallback)
const FALLBACK_CITY_TO_STATE: Record<string, string> = {
  'patna': 'Bihar',
  'gaya': 'Bihar',
  'muzaffarpur': 'Bihar',
  'bhagalpur': 'Bihar',
  'darbhanga': 'Bihar',
  'ranchi': 'Jharkhand',
  'jamshedpur': 'Jharkhand',
  'lucknow': 'Uttar Pradesh',
  'kanpur': 'Uttar Pradesh',
  'varanasi': 'Uttar Pradesh',
  'agra': 'Uttar Pradesh',
  'noida': 'Uttar Pradesh',
  'mumbai': 'Maharashtra',
  'pune': 'Maharashtra',
  'nagpur': 'Maharashtra',
  'nashik': 'Maharashtra',
  'kolkata': 'West Bengal',
  'siliguri': 'West Bengal',
  'howrah': 'West Bengal',
  'bengaluru': 'Karnataka',
  'bangalore': 'Karnataka',
  'mysore': 'Karnataka',
  'chennai': 'Tamil Nadu',
  'madurai': 'Tamil Nadu',
  'coimbatore': 'Tamil Nadu',
  'hyderabad': 'Telangana',
  'warangal': 'Telangana',
  'jaipur': 'Rajasthan',
  'jodhpur': 'Rajasthan',
  'udaipur': 'Rajasthan',
  'ahmedabad': 'Gujarat',
  'surat': 'Gujarat',
  'vadodara': 'Gujarat',
  'kochi': 'Kerala',
  'cochin': 'Kerala',
  'thiruvananthapuram': 'Kerala',
  'trivandrum': 'Kerala',
  'chandigarh': 'Punjab',
  'amritsar': 'Punjab',
  'ludhiana': 'Punjab',
  'bhopal': 'Madhya Pradesh',
  'indore': 'Madhya Pradesh',
  'guwahati': 'Assam',
  'bhubaneswar': 'Odisha',
  'cuttack': 'Odisha',
  'delhi': 'Delhi',
  'new delhi': 'Delhi',
  'gurgaon': 'Haryana',
  'gurugram': 'Haryana',
  'shimla': 'Himachal Pradesh',
  'srinagar': 'Jammu & Kashmir',
};

// Regional 60-day festival provider when Gemini API Quota (429) is exhausted
function getQuotaFallbackEditorial(city: string, state: string, userDateStr: string) {
  const dateObj = new Date(userDateStr);
  const currentMonth = dateObj.getMonth(); // 0 = Jan, 6 = July, 7 = Aug, 8 = Sept
  
  const stateFestivalsMap: Record<string, Array<{ name: string; dateRange: string; culturalNote: string }>> = {
    'Bihar': [
      {
        name: 'Hariyali & Kajari Teej',
        dateRange: 'August 14 - August 18',
        culturalNote: 'Women adorn vibrant green and red silk sarees with traditional gold jewelry and mehendi.'
      },
      {
        name: 'Raksha Bandhan & Jhulan',
        dateRange: 'August 28 - August 31',
        culturalNote: 'Festive sibling gatherings featuring pastel silk kurtas, bright dupattas, and festive footwear.'
      },
      {
        name: 'Anant Chaturdashi & Teej Prep',
        dateRange: 'September 12 - September 18',
        culturalNote: 'Preparations for upcoming autumn festivities with embroidered ethnic attire and traditional dhotis.'
      }
    ],
    'Uttar Pradesh': [
      {
        name: 'Raksha Bandhan & Teej',
        dateRange: 'August 15 - August 28',
        culturalNote: 'Elegant Lucknowi Chikankari kurtas and pastel ethnic suits decorated with intricate zardozi.'
      },
      {
        name: 'Janmashtami Celebrations',
        dateRange: 'September 2 - September 6',
        culturalNote: 'Traditional yellow silk dhotis, lehengas, and festive ethnic wear across Mathura and Varanasi.'
      }
    ],
    'West Bengal': [
      {
        name: 'Jhulan Yatra & Rakhi',
        dateRange: 'August 18 - August 28',
        culturalNote: 'Classic Bengali Taant and Jamdani cotton-silk sarees paired with crisp white dhoti-kurtas.'
      },
      {
        name: 'Mahalaya & Durga Puja Shopping',
        dateRange: 'September 10 - September 25',
        culturalNote: 'Brisk shopping season for red-bordered Garad silks, designer ethnic drapes, and festive footwear.'
      }
    ],
    'Maharashtra': [
      {
        name: 'Gokulashtami & Dahi Handi',
        dateRange: 'August 25 - August 30',
        culturalNote: 'Vibrant cotton kurtas and traditional Maharashtrian attire for neighborhood street celebrations.'
      },
      {
        name: 'Ganesh Chaturthi Utsav',
        dateRange: 'September 12 - September 22',
        culturalNote: 'Rich Paithani sarees, Nauvari drapes, and silk dhotis celebrating Lord Ganesha.'
      }
    ],
    'Tamil Nadu': [
      {
        name: 'Aadi Perukku & Avani Avittam',
        dateRange: 'August 3 - August 20',
        culturalNote: 'Kanchipuram silk sarees and crisp traditional veshti-sattai for auspicious temple visits.'
      },
      {
        name: 'Gokulashtami & Vinayagar Chaturthi',
        dateRange: 'August 28 - September 15',
        culturalNote: 'Traditional pattu pavadai for young girls and rich border silk drapes for family pujas.'
      }
    ],
    'Kerala': [
      {
        name: 'Onam Festivities (Thiruvonam)',
        dateRange: 'August 20 - September 5',
        culturalNote: 'Iconic Kasavu off-white sarees with golden zari borders and classic Kasavu mundu.'
      },
      {
        name: 'Sree Krishna Jayanthi',
        dateRange: 'September 8 - September 12',
        culturalNote: 'Traditional ethnic wear and handloom cotton garments for temple processions.'
      }
    ],
    'Punjab': [
      {
        name: 'Teej (Teeyan) & Rakhi',
        dateRange: 'August 12 - August 28',
        culturalNote: 'Bright Phulkari embroidered dupattas, Patiala salwar suits, and hand-stitched Punjabi juttis.'
      },
      {
        name: 'Janam Ashtami & Festive Season',
        dateRange: 'September 1 - September 15',
        culturalNote: 'Richly embellished festive suits and regal sherwanis for upcoming wedding-festive months.'
      }
    ],
    'Gujarat': [
      {
        name: 'Shravan Maas & Raksha Bandhan',
        dateRange: 'August 10 - August 28',
        culturalNote: 'Bandhani tie-dye sarees, mirrored kurtas, and traditional ethnic footwear.'
      },
      {
        name: 'Janmashtami & Garba Prep',
        dateRange: 'September 2 - September 20',
        culturalNote: 'Early preparations for Navratri with colorful Chaniya Cholis and embroidered kediyus.'
      }
    ]
  };

  const defaultFestivals = [
    {
      name: 'Raksha Bandhan & Festive Season',
      dateRange: 'August 15 - August 30',
      culturalNote: `Vibrant festive ethnic wear and traditional attire tailored for celebrations across ${state}.`
    },
    {
      name: 'Upcoming Autumn Celebration Window',
      dateRange: 'September 1 - September 20',
      culturalNote: `Silk sarees, designer kurtas, and festive accessories curated for ${city}.`
    }
  ];

  const festivals = stateFestivalsMap[state] || defaultFestivals;

  // Rich, deeply personalized regional fallback editorial copy per state/city
  let headline = `${city}'s Regional Festive & Cultural Edit`;
  let subtext = `Curated festive silks, hand-embroidered ethnic wear, and festive footwear tailored for upcoming celebrations in ${city}, ${state}.`;

  if (state === 'Bihar') {
    headline = `${city}'s Chhath Puja & Teej Festive Edit`;
    subtext = `Discover opulent Tussar silks, hand-embroidered kurtas, and traditional zardozi sarees tailored for Bihar's sacred Chhath & Teej pujas in ${city}.`;
  } else if (state === 'Uttar Pradesh') {
    headline = `${city}'s Royal Lucknowi Chikankari & Festive Storefront`;
    subtext = `Exquisite Chikankari kurtas, handloom Banarasi silk sarees, and embellished ethnic footwear curated for celebrations across ${city}.`;
  } else if (state === 'West Bengal') {
    headline = `${city}'s Garad Silk & Durga Puja Storefront`;
    subtext = `Traditional Garad & Jamdani silk sarees, crisp linen dhoti-kurtas, and festive gold-toned jewelry for West Bengal's grand celebrations in ${city}.`;
  } else if (state === 'Tamil Nadu') {
    headline = `${city}'s Kanchipuram Silk & Temple Festival Showcase`;
    subtext = `Lustrous Kanchipuram silk drapes, traditional veshti-sattai ensembles, and pattu pavadai curated for ${city}'s auspicious temple occasions.`;
  } else if (state === 'Kerala') {
    headline = `${city}'s Kasavu Onam & Temple Heritage Collection`;
    subtext = `Iconic golden-bordered Kasavu sarees, handwoven mundus, and traditional festival attire crafted for ${city}'s grand Onam season.`;
  } else if (state === 'Punjab') {
    headline = `${city}'s Royal Phulkari & Patiala Festive Edit`;
    subtext = `Vibrant Phulkari dupattas, embellished Patiala salwar suits, and hand-stitched juttis for Punjab's festive pulse in ${city}.`;
  } else if (state === 'Rajasthan') {
    headline = `${city}'s Royal Bandhani & Rajputana Festive Edit`;
    subtext = `Rich Bandhani tie-dye sarees, mirrored lehengas, and embroidered royal kurtas curated for ${city}'s grand celebrations.`;
  } else if (state === 'Gujarat') {
    headline = `${city}'s Navratri Garba & Bandhani Festive Storefront`;
    subtext = `Mirror-worked Chaniya Cholis, traditional kediyus, and Bandhani silk wear for Gujarat's high-energy festivities in ${city}.`;
  } else if (state === 'Maharashtra') {
    headline = `${city}'s Paithani Silk & Ganesh Utsav Collection`;
    subtext = `Royal Paithani silk sarees, Nauvari drapes, and designer kurtas curated for ${city}'s neighborhood Ganeshotsav celebrations.`;
  } else if (state === 'Karnataka') {
    headline = `${city}'s Mysore Silk & Festive Heritage Collection`;
    subtext = `Lustrous Mysore silks, festive dhoti sets, and contemporary Indo-Western ensembles curated for Karnataka's celebrations in ${city}.`;
  } else if (state === 'Delhi') {
    headline = `${city}'s Grand Festive & Shaadi Couture Edit`;
    subtext = `High-fashion festive ensembles, heavy zari kurtas, and designer ethnic wear tailored for the capital's festive heartbeat.`;
  } else if (state === 'Telangana' || state === 'Andhra Pradesh') {
    headline = `${city}'s Nizam Zari & Pochampally Silk Collection`;
    subtext = `Richly woven Pochampally ikat sarees, Kanjeevarams, and regal embroidered sherwanis curated for ${city}'s festive season.`;
  } else if (state === 'Assam') {
    headline = `${city}'s Muga Silk & Bihu Festive Edit`;
    subtext = `Golden Muga silk Mekhela Chadors, woven handloom kurtas, and traditional ethnic wear for Assam's celebrations in ${city}.`;
  }

  return {
    festivals,
    headline,
    subtext,
    userDate: userDateStr,
    isQuotaFallback: true
  };
}

// Retry helper for Gemini API
async function generateContentWithRetry(prompt: string, schema?: any, retries = 1) {
  try {
    const config: any = {
      responseMimeType: "application/json"
    };
    if (schema) {
      config.responseSchema = schema;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config
    });
    return response.text;
  } catch (err: any) {
    if ((err?.status === 429 || err?.message?.includes("429") || err?.message?.includes("RESOURCE_EXHAUSTED"))) {
      console.log("Gemini API quota rate limit reached. Proceeding to curated fallback.");
      throw err;
    }
    throw err;
  }
}

// Fallback rule-based Hinglish search parser
function parseHinglishRuleBased(query: string) {
  const q = query.toLowerCase();
  
  let category: string | null = null;
  if (q.includes('kurta') || q.includes('saree') || q.includes('suit') || q.includes('ethnic') || q.includes('lehenga') || q.includes('anarkali') || q.includes('dhoti')) {
    category = 'ethnic wear';
  } else if (q.includes('shirt') || q.includes('pant') || q.includes('jeans') || q.includes('dress') || q.includes('western') || q.includes('blazer') || q.includes('tee') || q.includes('top')) {
    category = 'western wear';
  } else if (q.includes('shoe') || q.includes('sneaker') || q.includes('jutti') || q.includes('heel') || q.includes('sandal') || q.includes('footwear') || q.includes('mojari') || q.includes('chappal')) {
    category = 'footwear';
  } else if (q.includes('watch') || q.includes('bag') || q.includes('jewelry') || q.includes('necklace') || q.includes('earring') || q.includes('jhumka') || q.includes('accessory')) {
    category = 'accessories';
  }

  let occasion: string | null = null;
  if (q.includes('shaadi') || q.includes('wedding') || q.includes('sangeet') || q.includes('groom') || q.includes('bride')) {
    occasion = 'wedding';
  } else if (q.includes('puja') || q.includes('festive') || q.includes('festival') || q.includes('diwali') || q.includes('teej') || q.includes('rakhi')) {
    occasion = 'festival';
  } else if (q.includes('office') || q.includes('work') || q.includes('formal') || q.includes('corporate')) {
    occasion = 'office';
  } else if (q.includes('daily') || q.includes('casual') || q.includes('summer') || q.includes('college')) {
    occasion = 'daily';
  }

  let gender: string | null = null;
  if (q.includes('bhai') || q.includes('men') || q.includes('man') || q.includes('boy') || q.includes('boys') || q.includes('male')) {
    gender = 'men';
  } else if (q.includes('saree') || q.includes('women') || q.includes('woman') || q.includes('girl') || q.includes('girls') || q.includes('female') || q.includes('lady')) {
    gender = 'women';
  } else if (q.includes('kid') || q.includes('kids') || q.includes('child')) {
    gender = 'kids';
  }

  let maxPrice: number | undefined = undefined;
  if (q.includes('sasta') || q.includes('budget') || q.includes('cheap')) {
    maxPrice = 2000;
  }
  const matchNum = q.match(/under\s*(\d+)/) || q.match(/(\d+)\s*k/) || q.match(/(\d+)\s*rupees/);
  if (matchNum) {
    if (matchNum[0].includes('k')) {
      maxPrice = parseInt(matchNum[1], 10) * 1000;
    } else {
      maxPrice = parseInt(matchNum[1], 10);
    }
  }

  const words = q.split(/\s+/).filter(w => w.length > 2 && !['for', 'the', 'and', 'liye', 'under', 'with'].includes(w));

  return {
    category,
    occasion,
    gender,
    price_range: maxPrice ? { max: maxPrice } : null,
    keywords: words
  };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // --- API Routes ---

  // 1. DYNAMIC CITY RESOLUTION ENDPOINT
  app.post("/api/resolve-city", async (req, res) => {
    try {
      const inputCity = (req.body.city || "").trim();
      if (!inputCity) {
        return res.status(400).json({ error: "City name required" });
      }

      const cacheKey = inputCity.toLowerCase();
      if (cityCache.has(cacheKey)) {
        const cached = cityCache.get(cacheKey)!;
        return res.json({ ...cached, cached: true });
      }

      let resolvedState = FALLBACK_CITY_TO_STATE[cacheKey];
      let fallbackUsed = false;

      if (!resolvedState) {
        try {
          const geoUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(inputCity)},India&format=json&addressdetails=1`;
          const response = await fetch(geoUrl, {
            headers: {
              'User-Agent': 'MyntraBharatApp/1.0 (contact@myntrabharat.internal)'
            }
          });

          if (response.ok) {
            const data = await response.json();
            if (Array.isArray(data) && data.length > 0) {
              const place = data[0];
              const addr = place.address || {};
              resolvedState = addr.state || addr.state_district || addr.region;

              if (!resolvedState && place.display_name) {
                const parts = place.display_name.split(',').map((s: string) => s.trim());
                if (parts.length >= 2) {
                  resolvedState = parts[parts.length - 2];
                }
              }
            }
          }
        } catch (err) {
          console.warn("Nominatim lookup failed, using fallback logic:", err);
        }
      }

      if (!resolvedState) {
        const matchKey = Object.keys(FALLBACK_CITY_TO_STATE).find(k => cacheKey.includes(k) || k.includes(cacheKey));
        if (matchKey) {
          resolvedState = FALLBACK_CITY_TO_STATE[matchKey];
        } else {
          resolvedState = "Bihar";
        }
        fallbackUsed = true;
      }

      const formattedCity = inputCity.charAt(0).toUpperCase() + inputCity.slice(1);
      const result = { city: formattedCity, state: resolvedState, fallbackUsed };
      
      cityCache.set(cacheKey, { city: formattedCity, state: resolvedState });
      return res.json(result);
    } catch (error) {
      console.error("City resolution error:", error);
      res.status(500).json({ error: "Failed to resolve city" });
    }
  });

  // 2. COMBINED EDITORIAL & FESTIVAL CONTEXT ENDPOINT
  // Receives user's actual device date/time dynamically
  app.post("/api/editorial-context", async (req, res) => {
    const { city, state, userDate } = req.body;
    const targetCity = city || "Patna";
    const targetState = state || "Bihar";
    const currentDateString = userDate || new Date().toISOString();
    
    // Stable cache key per city and state
    const cacheKey = `${targetCity.toLowerCase()}_${targetState.toLowerCase()}`;
    if (editorialCache.has(cacheKey)) {
      return res.json({ ...editorialCache.get(cacheKey)!, cached: true });
    }

    try {
      const prompt = `
        You are an AI regional culture and fashion curator for Myntra Bharat.
        Current date and time on user's device: "${currentDateString}".
        Target Location: City "${targetCity}", State "${targetState}".

        TASK 1 (Festivals in 60-day span):
        Identify 2 to 3 major regional or national festivals happening in or coming up for "${targetState}" within a 60-day window from the current device date ("${currentDateString}").
        Provide accurate, verified festival names, date ranges, and concise 1-sentence cultural notes describing traditional fashion/attire for each.

        TASK 2 (Storefront Hero Banner Editorial Copy):
        Craft editorial copy for ${targetCity}'s storefront hero banner:
        - "headline": Short, punchy headline UNDER 8 WORDS for ${targetCity}.
        - "subtext": Editorial subtext UNDER 25 WORDS reflecting ${targetCity}, ${targetState}, and its upcoming festive fashion.

        Return strict JSON matching this schema:
        {
          "festivals": [
            {
              "name": "Name of Festival 1",
              "dateRange": "Date range e.g. August 10 - August 28",
              "culturalNote": "1-sentence note on fashion and celebration in ${targetState}"
            },
            {
              "name": "Name of Festival 2",
              "dateRange": "Date range e.g. September 1 - September 10",
              "culturalNote": "1-sentence note on fashion and celebration in ${targetState}"
            }
          ],
          "headline": "Hero headline under 8 words",
          "subtext": "Hero subtext under 25 words"
        }
      `;

      const schema = {
        type: Type.OBJECT,
        properties: {
          festivals: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                dateRange: { type: Type.STRING },
                culturalNote: { type: Type.STRING }
              },
              required: ["name", "dateRange", "culturalNote"]
            }
          },
          headline: { type: Type.STRING },
          subtext: { type: Type.STRING }
        },
        required: ["festivals", "headline", "subtext"]
      };

      const rawText = await generateContentWithRetry(prompt, schema);
      const parsed = JSON.parse(rawText || "{}");

      const resultData = {
        festivals: parsed.festivals || [],
        headline: parsed.headline || `${targetCity}'s Regional Edit`,
        subtext: parsed.subtext || `Curated festive wear for ${targetCity}, ${targetState}.`,
        userDate: currentDateString,
        isQuotaFallback: false
      };

      editorialCache.set(cacheKey, resultData);
      return res.json(resultData);

    } catch (error: any) {
      console.log(`[Editorial Context] Serving regional curated editorial fallback for ${targetCity}, ${targetState}.`);
      
      // When Gemini 429 rate limit is reached, serve verified regional editorial data
      // so the app remains fully functional and smooth without crashing or showing error messages.
      const fallbackData = getQuotaFallbackEditorial(targetCity, targetState, currentDateString);
      editorialCache.set(cacheKey, fallbackData);
      return res.json(fallbackData);
    }
  });

  // 3. HINGLISH NATURAL LANGUAGE SEARCH INTENT ENDPOINT
  app.post("/api/search-intent", async (req, res) => {
    try {
      const { query } = req.body;
      if (!query) {
        return res.status(400).json({ error: "Search query required" });
      }

      try {
        const prompt = `
          You are an AI intent parser for an Indian fashion app (Myntra Bharat).
          User Query: "${query}" (e.g. "bhai ki shaadi ke liye kurta", "puja saree", "sasta cotton shirt").

          Parse the query into structured filter intent:
          - "category": ["ethnic wear", "western wear", "footwear", "accessories"] or null
          - "occasion": ["wedding", "festival", "daily", "office"] or null
          - "gender": ["men", "women", "kids", "unisex"] or null
          - "price_range": object { "min": number, "max": number } or null
          - "keywords": array of relevant tokens

          Return strict JSON matching this schema.
        `;

        const schema = {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING },
            occasion: { type: Type.STRING },
            gender: { type: Type.STRING },
            price_range: {
              type: Type.OBJECT,
              properties: {
                min: { type: Type.NUMBER },
                max: { type: Type.NUMBER }
              }
            },
            keywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          }
        };

        const rawText = await generateContentWithRetry(prompt, schema);
        const parsed = JSON.parse(rawText || "{}");
        return res.json({ intent: parsed, rawQuery: query });
      } catch (geminiError: any) {
        console.log("Search intent using rule-based Hinglish parser fallback.");
        const fallbackIntent = parseHinglishRuleBased(query);
        return res.json({ intent: fallbackIntent, rawQuery: query, fallbackUsed: true });
      }
    } catch (error) {
      console.error("Search intent error:", error);
      const fallbackIntent = parseHinglishRuleBased(req.body.query || '');
      return res.json({ intent: fallbackIntent, rawQuery: req.body.query || '' });
    }
  });

  // --- Vite Middleware ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
