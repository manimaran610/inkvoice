import { transliterate } from "indic-transliterator";

const tamilProductWords: Record<string, string[]> = {
  apple: ["ஆப்பிள்"],
  banana: ["வாழைப்பழம்"],
  beans: ["பீன்ஸ்"],
  brinjal: ["கத்தரிக்காய்", "கத்திரிக்காய்"],
  cabbage: ["முட்டைக்கோஸ்", "முட்டைக்கோசு"],
  carrot: ["கேரட்"],
  cauliflower: ["காலிஃப்ளவர்", "பூக்கோசு"],
  chilli: ["மிளகாய்"],
  "green chilli": ["பச்சை மிளகாய்"],
  coconut: ["தேங்காய்"],
  coriander: ["கொத்தமல்லி"],
  cucumber: ["வெள்ளரிக்காய்"],
  garlic: ["பூண்டு"],
  ginger: ["இஞ்சி"],
  grapes: ["திராட்சை"],
  lemon: ["எலுமிச்சை"],
  mango: ["மாம்பழம்"],
  milk: ["பால்"],
  onion: ["வெங்காயம்", "பெரிய வெங்காயம்", "சின்ன வெங்காயம்"],
  orange: ["ஆரஞ்சு"],
  okra: ["வெண்டைக்காய்"],
  "lady finger": ["வெண்டைக்காய்"],
  potato: ["உருளைக்கிழங்கு"],
  pumpkin: ["பூசணி"],
  rice: ["அரிசி"],
  spinach: ["கீரை"],
  tomato: ["தக்காளி", "நாட்டுத் தக்காளி"],
  watermelon: ["தர்பூசணி"],
  turmeric: ["மஞ்சள்"],
  "curry leaves": ["கறிவேப்பிலை"],
  "mustard seeds": ["கடுகு"],
  pepper: ["மிளகு"],
  tamarind: ["புளி"],
  "sweet potato": ["சர்க்கரைவள்ளிக்கிழங்கு"],
};

const tamilTanglishAliases: Record<string, string> = {
  thakkali: "tomato",
  takkali: "tomato",
  thengai: "coconut",
  thenga: "coconut",
  vengayam: "onion",
  venkayam: "onion",
  vankayam: "onion",
  "pachai milagai": "green chilli",
  urulaikilangu: "potato",
  urulaikizhangu: "potato",
  urulaikilanku: "potato",
  kathirikai: "brinjal",
  kaththirikai: "brinjal",
  katharikkai: "brinjal",
  vendakkai: "okra",
  vendakai: "okra",
  vendaikai: "okra",
  vazhaipazham: "banana",
  elumichai: "lemon",
  poondu: "garlic",
  poondhu: "garlic",
  inji: "ginger",
  keerai: "spinach",
  milagai: "chilli",
  pachaimilagai: "green chilli",
  manjal: "turmeric",
  puli: "tamarind",
  milagu: "pepper",
  karuveppilai: "curry leaves",
  kadugu: "mustard seeds",
};

const tamilNameTranslations: Record<string, string[]> = {
  adayar: ["அடையார்"],
  adyar: ["அடையார்"],
  ananda: ["ஆனந்த"],
  anandha: ["ஆனந்த"],
  bhavan: ["பவன்"],
  hotel: ["ஹோட்டல்"],
  murugesan: ["முருகேசன்"],
};

function normalize(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ");
}

function productWordChoices(word: string): string[] {
  const normalized = normalize(word);
  const nameChoices = tamilNameTranslations[normalized];
  if (nameChoices) return nameChoices;
  const alias = tamilTanglishAliases[normalized];
  const productChoices = tamilProductWords[alias || normalized];
  if (productChoices) return productChoices;
  return [translateWord(word)];
}

function translateWord(word: string): string {
  const normalized = normalize(word);
  const nameTranslation = tamilNameTranslations[normalized]?.[0];
  if (nameTranslation) return nameTranslation;
  const alias = tamilTanglishAliases[normalized];
  const productChoices = tamilProductWords[alias || normalized];
  return productChoices?.[0] ?? transliterate(word, "tamil");
}

export function tamilProductName(value: string): string {
  const normalized = normalize(value);
  const nameTranslation = tamilNameTranslations[normalized]?.[0];
  if (nameTranslation) return nameTranslation;
  const direct = tamilProductWords[tamilTanglishAliases[normalized] || normalized];
  if (direct) return direct[0];
  return value
    .split(/(\s+)/)
    .map((part) => (/^\s+$/.test(part) ? part : translateWord(part)))
    .join("");
}

export function tamilProductNameSuggestions(value: string): string[] {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const normalized = normalize(value);
  const nameTranslations = tamilNameTranslations[normalized];
  if (nameTranslations) return Array.from(new Set(nameTranslations));
  const direct = tamilProductWords[tamilTanglishAliases[normalized] || normalized];
  if (direct) return Array.from(new Set(direct));

  const translatedWords = words.map(translateWord);
  const primary = translatedWords.join(" ");
  const suggestions = new Set([primary]);
  for (let index = 0; index < words.length; index++) {
    for (const choice of productWordChoices(words[index])) {
      const candidate = [...translatedWords];
      candidate[index] = choice;
      suggestions.add(candidate.join(" "));
    }
  }
  return Array.from(suggestions);
}

export async function fetchTamilTransliterationSuggestions(
  value: string,
  signal: AbortSignal,
  request: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response> = fetch,
): Promise<string[]> {
  const normalized = normalize(value);
  if (!normalized || tamilProductWords[normalized]) return [];
  if (!/[a-z]/i.test(value)) return [];

  const params = new URLSearchParams({
    text: value,
    itc: "ta-t-i0-und",
    num: "13",
    cp: "0",
    cs: "0",
    ie: "utf-8",
    oe: "utf-8",
    app: "demopage",
  });
  const response = await request(`https://inputtools.google.com/request?${params}`, { signal });
  if (!response.ok) {
    throw new Error(`Tamil suggestions request failed (${response.status})`);
  }

  const payload: unknown = await response.json();
  if (!Array.isArray(payload) || payload[0] !== "SUCCESS" || !Array.isArray(payload[1])) {
    throw new Error("Tamil suggestions response was invalid");
  }

  const suggestions = payload[1].flatMap((entry: unknown) =>
    Array.isArray(entry) && Array.isArray(entry[1])
      ? entry[1].filter((candidate: unknown): candidate is string => typeof candidate === "string")
      : [],
  );
  return Array.from(new Set(suggestions.filter((suggestion: string) => suggestion.trim()))).slice(
    0,
    5,
  );
}
