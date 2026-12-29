declare module "indic-transliterator" {
  export function transliterate(text: string, script?: string): string;
  export function getSuggestions(word: string, script?: string): string[];
}
