/**
 * S Finder Multilingual Query Normalization & Language Support.
 * Provides deterministic translation, intent extraction, conversational stop-word removal,
 * and typo recovery for Hindi (Devanagari), Hinglish (Latin), and English context queries.
 */

export interface QueryAnalysis {
  originalQuery: string;
  normalizedQuery: string;
  searchTokens: string[];
  inferredContentType?: "MOVIE" | "SERIES";
  isHindiOrHinglish: boolean;
  hasTypoCorrection: boolean;
}

// 1. Conversational intent / filler words to strip out
const HINGLISH_FILLERS = new Set([
  "mujhe", "muje", "muze", "hume", "humko", "ek", "chahiye", "chahye", "chahie", "chahate",
  "batao", "dikhao", "dikhaye", "dikhayein", "bataiye", "batao", "btao",
  "koi", "kaisi", "kuch", "kuchh", "wali", "wala", "wale", "waali",
  "hai", "hain", "h", "ho", "ki", "ka", "ke", "k", "ko", "se", "me", "mein", "par", "pe",
  "apne", "apni", "apna", "jisme", "jismein", "jismei", "jismee", "jo", "jiski", "jiske",
  "honi", "hona", "hota", "hoti", "hote", "karte", "karta", "karti", "karne", "krne", "kare",
  "lagta", "lagti", "lagte", "lgta", "lgti", "lgte", "raha", "rahi", "rahe",
  "baat", "karo", "bhi", "toh", "to", "aisi", "aisa", "aise", "chala", "jata", "jaata",
  "dekhna", "dekhni", "dikha", "bata", "acha", "acchi", "accha", "badiya", "badhiya", "yaar", "bhai", "do",
  "wali", "vaali", "jaisi", "jaisa", "jaise", "sabse", "naya", "nayi", "purana", "purani", "hit", "best",
  "story", "kahani", "with", "a", "an", "the", "in", "and", "of", "but"
]);

const DEVANAGARI_FILLERS = new Set([
  "मुझे", "हमें", "हमको", "एक", "चाहिए", "बताओ", "दिखाओ", "दिखाइए", "बताइए",
  "कोई", "कैसी", "कुछ", "वाली", "वाला", "वाले",
  "है", "हैं", "की", "का", "के", "को", "से", "में", "पर",
  "अपने", "अपनी", "अपना", "जिसमें", "जो", "जिसकी", "जिसके",
  "होनी", "होना", "होता", "होती", "होते", "करते", "करता", "करती", "करने", "करें",
  "लगता", "लगती", "लगते", "रहा", "रही", "रहे",
  "बात", "करो", "भी", "तो", "ऐसी", "ऐसा", "ऐसे", "चला", "जाता",
  "कहानी", "और", "देखना", "देखनी", "चाहता", "चाहती", "दो", "बता", "दिखा",
  "अच्छी", "अच्छा", "सबसे", "जैसी", "जैसा", "नई", "पुरानी", "हिट", "सुपर",
  "मूवी", "फिल्म", "सीरीज", "शो", "सिनेमा", "धारावाहिक"
]);

// 2. Common typo replacements (English and Hinglish)
const TYPO_MAP: Record<string, string> = {
  "acton": "action",
  "dhamekdar": "dhamakedar",
  "dhamkedar": "dhamakedar",
  "dhamakedaar": "dhamakedar",
  "dhmakedar": "dhamakedar",
  "movi": "movie",
  "moovi": "movie",
  "seris": "series",
  "romentic": "romantic",
  "romntic": "romantic",
  "romanchik": "romanchak",
  "chahye": "chahiye",
  "lovrs": "lovers",
  "loopp": "loop",
  "krne": "karne",
  "lgta": "lagta",
  "filam": "film",
  "suspens": "suspense",
  "thril": "thriller",
  "thriler": "thriller",
  "mystry": "mystery",
  "horor": "horror",
  "fantacy": "fantasy",
  "mazedar": "majedar",
  "bolywood": "bollywood",
  "comdy": "comedy"
};

// 3. Concept / Keyword mappings to grounded English catalog terminology
const CONCEPT_MAP: Record<string, string[]> = {
  // Action, Revenge & Blockbusters
  "dhamakedar": ["dhamakedar", "action", "explosive", "blockbuster"],
  "dhamaka": ["dhamaka", "action", "explosive"],
  "धमाकेदार": ["dhamakedar", "action", "explosive", "blockbuster"],
  "masala": ["action", "comedy", "drama", "romance"],
  "मसाला": ["action", "comedy", "drama", "romance"],
  "zabardast": ["action", "thriller", "drama", "adventure"],
  "जबरदस्त": ["action", "thriller", "drama", "adventure"],
  "badla": ["revenge", "vengeance", "action", "thriller"],
  "inteqam": ["revenge", "vengeance", "crime", "drama"],
  "बदला": ["revenge", "vengeance", "action", "thriller"],
  "इंतकाम": ["revenge", "vengeance", "crime", "drama"],
  "action": ["action"],
  "एक्शन": ["action"],
  "ड्रामा": ["drama"],

  // Crime & Gangster
  "jurm": ["crime", "thriller"],
  "apradh": ["crime", "thriller", "mystery"],
  "gunda": ["crime", "gangster", "action"],
  "जुर्म": ["crime", "thriller"],
  "अपराध": ["crime", "thriller", "mystery"],
  "गैंगस्टर": ["gangster", "crime", "mafia"],
  "माफिया": ["mafia", "crime", "thriller"],

  // Emotional & Sad
  "bhavuk": ["emotional", "drama", "heartfelt"],
  "dukh": ["sad", "tragedy", "emotional", "drama"],
  "dard": ["pain", "emotional", "tragedy", "drama"],
  "भावुक": ["emotional", "drama", "heartfelt"],
  "इमोशनल": ["emotional", "drama"],

  // Sci-Fi & Space
  "antariksh": ["space", "science fiction", "sci-fi"],
  "vigyan": ["science fiction", "sci-fi"],
  "अंतरिक्ष": ["space", "science fiction", "sci-fi"],
  "विज्ञान": ["science fiction", "sci-fi"],
  "भविष्य": ["future", "science fiction", "sci-fi"],

  // Friendship & College
  "dosti": ["friendship", "friends", "buddy"],
  "yaari": ["friendship", "friends", "buddy"],
  "mitr": ["friendship", "friends"],
  "दोस्ती": ["friendship", "friends", "buddy"],
  "यारी": ["friendship", "friends", "buddy"],
  "कॉलेज": ["college", "students", "campus"],

  // Horror, Mystery & Folklore
  "bhoot": ["horror", "supernatural", "ghost", "thriller"],
  "pret": ["horror", "supernatural", "ghost"],
  "भूत": ["horror", "supernatural", "ghost", "thriller"],
  "भूतिया": ["horror", "haunted", "supernatural", "ghost"],
  "daravani": ["horror", "scary", "thriller"],
  "डरावनी": ["horror", "scary", "thriller"],
  "डर": ["horror", "fear", "scary"],
  "rahasya": ["mystery", "thriller", "secret"],
  "rahasyamay": ["mystery", "mysterious", "thriller"],
  "paheli": ["mystery", "puzzle", "detective"],
  "jasoos": ["detective", "mystery", "investigation"],
  "jasusi": ["detective", "spy", "mystery"],
  "रहस्य": ["mystery", "thriller", "secret"],
  "रहस्यमय": ["mystery", "mysterious", "thriller"],
  "पहेली": ["mystery", "puzzle", "detective"],
  "जासूसी": ["detective", "spy", "mystery"],
  "पौराणिक": ["mythology", "folklore", "fantasy"],
  "romanchak": ["thriller", "adventure", "mystery", "suspense"],
  "रोमांचक": ["thriller", "adventure", "mystery", "suspense"],

  // Romance, Love & Rivals
  "romantic": ["romantic"],
  "romance": ["romance", "romantic"],
  "love": ["love", "romance", "lovers"],
  "lovers": ["lovers", "love", "romance"],
  "रोमांटिक": ["romantic", "romance"],
  "pyar": ["love", "romance", "lovers"],
  "pyaar": ["love", "romance", "lovers"],
  "prem": ["love", "romance"],
  "ishq": ["love", "romance", "romantic", "drama"],
  "mohabbat": ["love", "romance", "drama"],
  "प्यार": ["love", "romance", "lovers"],
  "प्रेम": ["love", "romance"],
  "इश्क़": ["love", "romance", "romantic", "drama"],
  "इश्क": ["love", "romance", "romantic", "drama"],
  "मोहब्बत": ["love", "romance", "drama"],
  "dushman": ["enemies", "enemy", "rivals", "rivalry"],
  "दुश्मन": ["enemies", "enemy", "rivals", "rivalry"],
  "enemy": ["enemies", "enemy", "rivals", "rivalry"],
  "enemies": ["enemies", "enemy", "rivals", "rivalry"],
  "rivalry": ["rivalry", "rivals", "enemies"],
  "rivals": ["rivals", "rivalry", "enemies"],
  "shatru": ["enemies", "enemy"],
  "शत्रु": ["enemies", "enemy"],
  "beti": ["daughter"],
  "बेटी": ["daughter"],
  "ladka": ["boy", "hero"],
  "लड़का": ["boy", "hero"],
  "ladki": ["girl", "heroine"],
  "लड़की": ["girl", "heroine"],
  "hero": ["hero"],
  "हीरो": ["hero"],

  // Twists & Suspense
  "twist": ["twist", "unexpected", "twists"],
  "twists": ["twist", "unexpected", "twists"],
  "ट्विस्ट": ["twist", "unexpected", "twists"],
  "achanak": ["unexpected", "sudden", "twist"],
  "अचानक": ["unexpected", "sudden", "twist"],
  "unexpected": ["unexpected", "twists"],
  "suspense": ["suspense", "thriller"],
  "सस्पेंस": ["suspense", "suspenseful", "thriller"],
  "thriller": ["thriller"],
  "थ्रिलर": ["thriller", "suspense"],

  // Comedy & Sitcom
  "comedy": ["comedy"],
  "कॉमेडी": ["comedy", "sitcom", "funny"],
  "majedar": ["funny", "comedy", "sitcom"],
  "मजेदार": ["funny", "comedy", "sitcom"],
  "hasya": ["comedy", "humor"],
  "हास्य": ["comedy", "humor"],
  "funny": ["funny", "comedy"],
  "family": ["family"],
  "फैमिली": ["family", "household", "family comedy"],
  "parivar": ["family", "household"],
  "parivaar": ["family", "household"],
  "परिवार": ["family", "household"],

  // Time & Loops
  "time": ["time"],
  "टाइम": ["time"],
  "samay": ["time"],
  "समय": ["time"],
  "past": ["past", "reliving", "history"],
  "ateet": ["past", "reliving", "history"],
  "अतीत": ["past", "reliving", "history"],
  "loop": ["time loop", "loop", "reliving", "relive", "same day"],
  "reliving": ["reliving", "relive", "time loop", "same day"],
  "relives": ["reliving", "relive", "time loop", "same day"],
  "relive": ["reliving", "relive", "time loop", "same day"],
  "baar baar": ["time loop", "reliving", "repeat"],
  "bar bar": ["time loop", "reliving", "repeat"],
  "बार-बार": ["time loop", "reliving", "repeat"],
  "lautata": ["reliving", "returns"],
  "लौटता": ["reliving", "returns"],

  // Cynical & High School
  "cynical": ["cynical", "sarcasm", "alienated"],
  "sarcastic": ["sarcasm", "cynical"],
  "व्यंग्यात्मक": ["cynical", "sarcasm"],
  "high school": ["high school"],
  "हाई स्कूल": ["high school"]
};

/**
 * Checks if text contains Devanagari Unicode characters (U+0900 to U+097F).
 */
export function containsDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

/**
 * Normalizes and analyzes a search query.
 * Extracts intent, language, typos, and maps to catalog concepts while preserving
 * exact title search integrity.
 */
export function analyzeQuery(rawQuery: string): QueryAnalysis {
  const originalQuery = (rawQuery || "").trim();
  if (!originalQuery) {
    return {
      originalQuery: "",
      normalizedQuery: "",
      searchTokens: [],
      isHindiOrHinglish: false,
      hasTypoCorrection: false
    };
  }

  const isDevanagari = containsDevanagari(originalQuery);
  let lower = originalQuery.toLowerCase();

  // 1. Detect Inferred Media Type
  let inferredContentType: "MOVIE" | "SERIES" | undefined;
  if (/\b(movies?|films?|cinema|movi|filam)\b/i.test(lower) || /मूवी|फिल्म|सिनेमा/.test(originalQuery)) {
    inferredContentType = "MOVIE";
  } else if (/\b(series|shows?|sitcom|dharaavahik)\b/i.test(lower) || /सीरीज|शो|धारावाहिक/.test(originalQuery)) {
    inferredContentType = "SERIES";
  }

  // 2. Tokenize and correct typos
  // Split on punctuation/spaces, preserving Devanagari script letters and combining marks (\p{L}\p{M})
  const rawWords = originalQuery
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}\s\-]/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(w => w.length > 0);

  let hasTypoCorrection = false;
  let hasHinglishOrHindi = isDevanagari;

  const correctedWords: string[] = [];
  for (const word of rawWords) {
    const wLower = word.toLowerCase();
    if (TYPO_MAP[wLower]) {
      correctedWords.push(TYPO_MAP[wLower]);
      hasTypoCorrection = true;
    } else {
      correctedWords.push(wLower);
    }
  }

  // 3. Multi-word phrase replacements
  let fullCorrected = correctedWords.join(" ");
  fullCorrected = fullCorrected
    .replace(/\bbaar\s+baar\b/g, "baar-baar")
    .replace(/\bbar\s+bar\b/g, "bar-bar")
    .replace(/बार\s+बार/g, "बार-बार")
    .replace(/\bhigh\s+school\b/g, "high-school")
    .replace(/\bहाई\s+स्कूल\b/g, "हाई-स्कूल");

  const normalizedTokens = fullCorrected.split(/\s+/);

  // Check for Hindi/Hinglish markers across corrected tokens and multi-word Hinglish phrases
  const englishStopSet = new Set(["story", "with", "a", "an", "the", "in", "and", "of", "but"]);
  const englishConceptKeys = new Set([
    "action", "romantic", "romance", "love", "lovers", "enemy", "enemies",
    "rivalry", "rivals", "hero", "twist", "twists", "unexpected", "suspense",
    "thriller", "comedy", "funny", "family", "time", "past", "loop",
    "reliving", "relives", "relive", "cynical", "sarcastic", "high school"
  ]);

  for (const token of normalizedTokens) {
    const cleanToken = token.replace(/-/g, " ");
    if (
      DEVANAGARI_FILLERS.has(cleanToken) ||
      (HINGLISH_FILLERS.has(cleanToken) && !englishStopSet.has(cleanToken)) ||
      (CONCEPT_MAP[cleanToken] && !englishConceptKeys.has(cleanToken)) ||
      (CONCEPT_MAP[token] && !englishConceptKeys.has(token))
    ) {
      hasHinglishOrHindi = true;
      break;
    }
  }

  // 4. Filter fillers and extract concept terms
  const searchConcepts = new Set<string>();
  for (const token of normalizedTokens) {
    const cleanToken = token.replace(/-/g, " ");

    // Check concept mapping first
    if (CONCEPT_MAP[cleanToken]) {
      for (const concept of CONCEPT_MAP[cleanToken]) {
        searchConcepts.add(concept);
      }
      continue;
    }

    if (CONCEPT_MAP[token]) {
      for (const concept of CONCEPT_MAP[token]) {
        searchConcepts.add(concept);
      }
      continue;
    }

    // Skip fillers
    if (HINGLISH_FILLERS.has(token) || DEVANAGARI_FILLERS.has(token)) {
      continue;
    }

    // Retain clean tokens
    if (cleanToken.length >= 2) {
      searchConcepts.add(cleanToken);
    }
  }

  const finalTokens = Array.from(searchConcepts);
  const normalizedQuery = finalTokens.join(" ");

  return {
    originalQuery,
    normalizedQuery: normalizedQuery || originalQuery,
    searchTokens: finalTokens,
    inferredContentType,
    isHindiOrHinglish: hasHinglishOrHindi,
    hasTypoCorrection
  };
}
