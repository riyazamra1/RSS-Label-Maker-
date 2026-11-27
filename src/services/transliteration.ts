import { AppSettings, TranslationCacheEntry } from '../types';

export interface TransliterationResult {
  sinhala: string;
  tamil: string;
  fromCache: boolean;
  provider: string;
  consumedFreeUse: boolean;
}

export interface TransliterationProvider {
  id: string;
  name: string;
  transliterate(englishText: string): Promise<{ sinhala: string; tamil: string }>;
}

/**
 * Curated Sri Lankan retail & food product dictionary for high-accuracy
 * script transliteration (same-word phonetic conversion, not semantic translation).
 */
const WORD_MAP: Record<string, { si: string; ta: string }> = {
  milk: { si: 'මිල්ක්', ta: 'மில்க்' },
  chocolate: { si: 'චොකලට්', ta: 'சாக்லேட்' },
  choco: { si: 'චොකෝ', ta: 'சோக்கோ' },
  dark: { si: 'ඩාර්ක්', ta: 'டார்க்' },
  white: { si: 'වයිට්', ta: 'வைட்' },
  biscuit: { si: 'බිස්කට්', ta: 'பிஸ்கட்' },
  biscuits: { si: 'බිස්කට්ස්', ta: 'பிஸ்கட்ஸ்' },
  cream: { si: 'ක්‍රීම්', ta: 'கிரீம்' },
  cracker: { si: 'ක්‍රැකර්', ta: 'கிராக்கர்' },
  wafer: { si: 'වේෆර්', ta: 'வேஃபர்' },
  wafers: { si: 'වේෆර්ස්', ta: 'வேஃபர்ஸ்' },
  cookie: { si: 'කුකී', ta: 'குக்கி' },
  cookies: { si: 'කුකීස්', ta: 'குக்கீஸ்' },
  butter: { si: 'බටර්', ta: 'பட்டர்' },
  cheese: { si: 'චීස්', ta: 'சீஸ்' },
  sugar: { si: 'ෂුගර්', ta: 'சுகர்' },
  salt: { si: 'සෝල්ට්', ta: 'சால்ட்' },
  tea: { si: 'ටී', ta: 'டீ' },
  coffee: { si: 'කෝපි', ta: 'காபி' },
  ceylon: { si: 'සිලෝන්', ta: 'சிலோன்' },
  black: { si: 'බ්ලැක්', ta: 'பிளாக்' },
  green: { si: 'ග්‍රීන්', ta: 'கிரீன்' },
  ginger: { si: 'ජින්ජර්', ta: 'ஜிஞ்சர்' },
  vanilla: { si: 'වැනිලා', ta: 'வெனிலா' },
  strawberry: { si: 'ස්ට්‍රෝබෙරි', ta: 'ஸ்ட்ராபெர்ரி' },
  mango: { si: 'මැන්ගෝ', ta: 'மேங்கோ' },
  orange: { si: 'ඔරේන්ජ්', ta: 'ஆரஞ்சு' },
  lemon: { si: 'ලෙමන්', ta: 'லெமன்' },
  coconut: { si: 'කොකනට්', ta: 'கோகோநட்' },
  oil: { si: 'ඔයිල්', ta: 'ஆயில்' },
  pure: { si: 'පියෝ', ta: 'பியூர்' },
  virgin: { si: 'වර්ජින්', ta: 'வர்ஜின்' },
  rice: { si: 'රයිස්', ta: 'ரைஸ்' },
  flour: { si: 'ෆ්ලවර්', ta: 'ஃப்ளவர்' },
  curry: { si: 'කරි', ta: 'கறி' },
  powder: { si: 'පවුඩර්', ta: 'பவுடர்' },
  chilli: { si: 'චිලී', ta: 'சில்லி' },
  pepper: { si: 'පෙපර්', ta: 'பெப்பர்' },
  spice: { si: 'ස්පයිස්', ta: 'ஸ்பைஸ்' },
  sauce: { si: 'සෝස්', ta: 'சாஸ்' },
  jam: { si: 'ජෑම්', ta: 'ஜாம்' },
  honey: { si: 'හනී', ta: 'ஹனி' },
  juice: { si: 'ජූස්', ta: 'ஜூஸ்' },
  drink: { si: 'ඩ්‍රින්ක්', ta: 'டிரிங்க்' },
  water: { si: 'වෝටර්', ta: 'வாட்டர்' },
  soda: { si: 'සෝඩා', ta: 'சோடா' },
  noodles: { si: 'නූඩ්ල්ස්', ta: 'நூடுல்ஸ்' },
  pasta: { si: 'පැස්ටා', ta: 'பாஸ்தா' },
  cake: { si: 'කේක්', ta: 'கேக்' },
  bar: { si: 'බාර්', ta: 'பார்' },
  bites: { si: 'බයිට්ස්', ta: 'பைட்ஸ்' },
  mix: { si: 'මික්ස්', ta: 'மிக்ஸ்' },
  pack: { si: 'පැක්', ta: 'பேக்' },
  family: { si: 'ෆැමිලි', ta: 'ஃபேமிலி' },
  gold: { si: 'ගෝල්ඩ්', ta: 'கோல்ட்' },
  classic: { si: 'ක්ලැසික්', ta: 'கிளாசிக்' },
  premium: { si: 'ප්‍රීමියම්', ta: 'பிரீமியம்' },
  special: { si: 'ස්පෙෂල්', ta: 'ஸ்பெஷல்' },
  fresh: { si: 'ෆ්‍රෙෂ්', ta: 'ஃபிரெஷ்' },
  sweet: { si: 'ස්වීට්', ta: 'ஸ்வீட்' },
  crispy: { si: 'ක්‍රිස්පි', ta: 'கிரிஸ்பி' },
  crunchy: { si: 'ක්‍රන්චි', ta: 'கிரஞ்சி' },
  nut: { si: 'නට්', ta: 'நட்' },
  nuts: { si: 'නට්ස්', ta: 'நட்ஸ்' },
  cashew: { si: 'කැෂූ', ta: 'கேஷ்யூ' },
  almond: { si: 'ආමන්ඩ්', ta: 'ஆல்மண்ட்' },
  hazelnut: { si: 'හේසල්නට්', ta: 'ஹேசல்நட்' },
  peanut: { si: 'පීනට්', ta: 'பீநட்' },
  caramel: { si: 'කැරමල්', ta: 'கேரமல்' },
  toffee: { si: 'ටොෆී', ta: 'டோஃபி' },
  candy: { si: 'කැන්ඩි', ta: 'கேண்டி' },
  shop: { si: 'ෂොප්', ta: 'ஷாப்' },
  super: { si: 'සුපර්', ta: 'சூப்பர்' },
  royal: { si: 'රෝයල්', ta: 'ராயல்' },
  original: { si: 'ඔරිජිනල්', ta: 'ஒரிஜினல்' },
  roasted: { si: 'රෝස්ටඩ්', ta: 'ரோஸ்டட்' },
  salted: { si: 'සෝල්ටඩ්', ta: 'சால்டட்' },
  organic: { si: 'ඕගනික්', ta: 'ஆர்கானிக்' },
  natural: { si: 'නැචුරල්', ta: 'நேச்சுரல்' },
  soap: { si: 'සෝප්', ta: 'சோப்' },
  shampoo: { si: 'ෂැම්පූ', ta: 'ஷாம்பூ' },
  herbal: { si: 'හර්බල්', ta: 'ஹெர்பல்' },
  snack: { si: 'ස්නැක්', ta: 'ஸ்நாக்' },
  chips: { si: 'චිප්ස්', ta: 'சிப்ஸ்' },
};

const SI_CONSONANTS: Array<[string, string]> = [
  ['ch', 'ච'],
  ['sh', 'ෂ'],
  ['th', 'ත'],
  ['dh', 'ධ'],
  ['ph', 'ෆ'],
  ['kh', 'ක'],
  ['gh', 'ඝ'],
  ['ng', 'ං'],
  ['b', 'බ'],
  ['c', 'ක'],
  ['d', 'ඩ'],
  ['f', 'ෆ'],
  ['g', 'ග'],
  ['h', 'හ'],
  ['j', 'ජ'],
  ['k', 'ක'],
  ['l', 'ල'],
  ['m', 'ම'],
  ['n', 'න'],
  ['p', 'ප'],
  ['q', 'ක'],
  ['r', 'ර'],
  ['s', 'ස'],
  ['t', 'ට'],
  ['v', 'ව'],
  ['w', 'ව'],
  ['x', 'ක්ස'],
  ['y', 'ය'],
  ['z', 'ස'],
];

const SI_VOWEL_STANDALONE: Record<string, string> = {
  aa: 'ආ',
  ee: 'ඊ',
  oo: 'ඌ',
  ai: 'ඓ',
  au: 'ඖ',
  a: 'අ',
  e: 'එ',
  i: 'ඉ',
  o: 'ඔ',
  u: 'උ',
};

const SI_VOWEL_SIGN: Record<string, string> = {
  aa: 'ා',
  ee: 'ී',
  oo: 'ූ',
  ai: 'ෛ',
  au: 'ෞ',
  a: '',
  e: 'ෙ',
  i: 'ි',
  o: 'ො',
  u: 'ු',
};

const TA_CONSONANTS: Array<[string, string]> = [
  ['ch', 'ச'],
  ['sh', 'ஷ'],
  ['th', 'த'],
  ['dh', 'த'],
  ['ph', 'ஃப'],
  ['ng', 'ங்'],
  ['b', 'ப'],
  ['c', 'க'],
  ['d', 'ட'],
  ['f', 'ஃப'],
  ['g', 'க'],
  ['h', 'ஹ'],
  ['j', 'ஜ'],
  ['k', 'க'],
  ['l', 'ல'],
  ['m', 'ம'],
  ['n', 'ன'],
  ['p', 'ப'],
  ['q', 'க'],
  ['r', 'ர'],
  ['s', 'ஸ'],
  ['t', 'ட'],
  ['v', 'வ'],
  ['w', 'வ'],
  ['x', 'க்ஸ'],
  ['y', 'ய'],
  ['z', 'ஸ'],
];

const TA_VOWEL_STANDALONE: Record<string, string> = {
  aa: 'ஆ',
  ee: 'ஈ',
  oo: 'ஊ',
  ai: 'ஐ',
  au: 'ஔ',
  a: 'அ',
  e: 'எ',
  i: 'இ',
  o: 'ஒ',
  u: 'உ',
};

const TA_VOWEL_SIGN: Record<string, string> = {
  aa: 'ா',
  ee: 'ீ',
  oo: 'ூ',
  ai: 'ை',
  au: 'ௌ',
  a: '',
  e: 'ெ',
  i: 'ி',
  o: 'ொ',
  u: 'ு',
};

function phoneticTransliterateWord(
  rawWord: string,
  consonants: Array<[string, string]>,
  vowelStandalone: Record<string, string>,
  vowelSign: Record<string, string>,
  virama: string
): string {
  const lower = rawWord.toLowerCase();
  let i = 0;
  let out = '';

  while (i < lower.length) {
    const ch = lower[i];
    if (!/[a-z]/.test(ch)) {
      out += rawWord[i];
      i++;
      continue;
    }

    // Check consonant match
    let matchedC: [string, string] | undefined;
    for (const pair of consonants) {
      if (lower.startsWith(pair[0], i)) {
        matchedC = pair;
        break;
      }
    }

    if (matchedC) {
      i += matchedC[0].length;
      const two = lower.slice(i, i + 2);
      const one = lower[i];
      if (two && two in vowelSign) {
        out += matchedC[1] + vowelSign[two];
        i += 2;
      } else if (one && one in vowelSign) {
        out += matchedC[1] + vowelSign[one];
        i += 1;
      } else {
        out += matchedC[1] + virama;
      }
      continue;
    }

    // Standalone vowel
    const two = lower.slice(i, i + 2);
    const one = lower[i];
    if (two && two in vowelStandalone) {
      out += vowelStandalone[two];
      i += 2;
    } else if (one && one in vowelStandalone) {
      out += vowelStandalone[one];
      i += 1;
    } else {
      out += rawWord[i];
      i++;
    }
  }

  return out;
}

function transliterateText(input: string): { sinhala: string; tamil: string } {
  const tokens = input.trim().split(/(\s+)/);
  const siTokens: string[] = [];
  const taTokens: string[] = [];

  for (const token of tokens) {
    if (/^\s+$/.test(token)) {
      siTokens.push(token);
      taTokens.push(token);
      continue;
    }

    const cleaned = token.replace(/[^a-zA-Z]/g, '').toLowerCase();
    const prefixMatch = token.match(/^[^a-zA-Z]*/)?.[0] ?? '';
    const suffixMatch = token.match(/[^a-zA-Z]*$/)?.[0] ?? '';

    if (cleaned && WORD_MAP[cleaned]) {
      siTokens.push(`${prefixMatch}${WORD_MAP[cleaned].si}${suffixMatch}`);
      taTokens.push(`${prefixMatch}${WORD_MAP[cleaned].ta}${suffixMatch}`);
    } else if (cleaned) {
      siTokens.push(
        `${prefixMatch}${phoneticTransliterateWord(
          cleaned,
          SI_CONSONANTS,
          SI_VOWEL_STANDALONE,
          SI_VOWEL_SIGN,
          '්'
        )}${suffixMatch}`
      );
      taTokens.push(
        `${prefixMatch}${phoneticTransliterateWord(
          cleaned,
          TA_CONSONANTS,
          TA_VOWEL_STANDALONE,
          TA_VOWEL_SIGN,
          '்'
        )}${suffixMatch}`
      );
    } else {
      siTokens.push(token);
      taTokens.push(token);
    }
  }

  return {
    sinhala: siTokens.join(''),
    tamil: taTokens.join(''),
  };
}

export const defaultTransliterationProvider: TransliterationProvider = {
  id: 'rss-phonetic-v1',
  name: 'RSS Script Transliteration Engine v1',
  async transliterate(englishText: string) {
    // Brief async boundary matching a network transliteration provider contract
    await new Promise((resolve) => setTimeout(resolve, 180));
    return transliterateText(englishText);
  },
};

export function makeCacheKey(sourceText: string, providerId: string): string {
  return `${providerId}::${sourceText.trim().toLowerCase()}`;
}

/**
 * Enforces REQUIREMENTS.md §11:
 * - Reuses cached results without consuming allowance
 * - Requires internet connection when uncached (checks navigator.onLine & simulateOffline)
 * - 5 free successful automatic uses; Premium required afterwards
 * - Failed attempts never consume a free use
 */
export async function requestProductNameTransliteration(params: {
  englishText: string;
  cache: TranslationCacheEntry[];
  settings: AppSettings;
  provider?: TransliterationProvider;
}): Promise<{
  result: TransliterationResult;
  newCacheEntry?: TranslationCacheEntry;
}> {
  const provider = params.provider ?? defaultTransliterationProvider;
  const trimmed = params.englishText.trim();
  if (!trimmed) {
    throw new Error('Enter an English product name before transliterating.');
  }

  const key = makeCacheKey(trimmed, provider.id);
  const existing = params.cache.find((entry) => entry.key === key);
  if (existing) {
    return {
      result: {
        sinhala: existing.sinhala,
        tamil: existing.tamil,
        fromCache: true,
        provider: existing.provider,
        consumedFreeUse: false,
      },
    };
  }

  const isOffline =
    params.settings.simulateOffline ||
    (typeof navigator !== 'undefined' && navigator.onLine === false);
  if (isOffline) {
    throw new Error(
      'Automatic transliteration requires an internet connection. Cached results and manual Sinhala/Tamil entry remain available offline.'
    );
  }

  const remainingFree = Math.max(
    0,
    params.settings.transliterationFreeLimit - params.settings.transliterationFreeUsesUsed
  );
  if (!params.settings.isPremiumActive && remainingFree <= 0) {
    throw new Error(
      'Your 5 free automatic transliteration uses have been used. Activate RSS Premium for unlimited automatic transliteration, or type Sinhala & Tamil manually for free.'
    );
  }

  const generated = await provider.transliterate(trimmed);
  const newCacheEntry: TranslationCacheEntry = {
    key,
    sourceText: trimmed,
    sinhala: generated.sinhala,
    tamil: generated.tamil,
    provider: provider.id,
    cachedAt: new Date().toISOString(),
  };

  return {
    result: {
      sinhala: generated.sinhala,
      tamil: generated.tamil,
      fromCache: false,
      provider: provider.id,
      consumedFreeUse: !params.settings.isPremiumActive,
    },
    newCacheEntry,
  };
}
