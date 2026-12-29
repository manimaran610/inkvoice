import { describe, expect, test } from "bun:test";
import {
  fetchTamilTransliterationSuggestions,
  tamilProductName,
  tamilProductNameSuggestions,
} from "../lib/tamil-transliteration";

describe("Tamil product names", () => {
  test("uses a known Tamil product translation", () => {
    expect(tamilProductName("tomato")).toBe("தக்காளி");
    expect(tamilProductName("thakkali")).toBe("தக்காளி");
    expect(tamilProductName("vengayam")).toBe("வெங்காயம்");
    expect(tamilProductName("pachai milagai")).toBe("பச்சை மிளகாய்");
  });

  test("transliterates common Tamil business names accurately offline", () => {
    const input = "Adayar ananda Bhavan";
    const expected = "அடையார் ஆனந்த பவன்";

    expect(tamilProductName(input)).toBe(expected);
    expect(tamilProductNameSuggestions(input)[0]).toBe(expected);
  });

  test("transliterates Murugesan hotel accurately offline", () => {
    const input = "Murugesan hotel";
    const expected = "முருகேசன் ஹோட்டல்";

    expect(tamilProductName(input)).toBe(expected);
    expect(tamilProductNameSuggestions(input)[0]).toBe(expected);
  });

  test("offers the known Tamil product variants for Tanglish input", () => {
    const suggestions = tamilProductNameSuggestions("venkayam");

    expect(suggestions[0]).toBe("வெங்காயம்");
    expect(suggestions).toContain("பெரிய வெங்காயம்");
    expect(suggestions).toContain("சின்ன வெங்காயம்");
  });

  test("uses phonetic transliteration suggestions for unknown Tanglish words", () => {
    const suggestions = tamilProductNameSuggestions("paneer");
    expect(suggestions).toHaveLength(1);
    expect(suggestions[0]).not.toBe("paneer");
    expect(suggestions.every((suggestion) => /\p{Script=Tamil}/u.test(suggestion))).toBe(true);
  });

  test("uses the Google Input Tools Tamil endpoint for live alternatives", async () => {
    let requestUrl = "";
    const request = async (input: RequestInfo | URL) => {
      requestUrl = String(input);
      return new Response(
        JSON.stringify([
          "SUCCESS",
          [["Murugesan hotel", ["முருகேசன் ஹோட்டல்", "முருகேசன் ஹோட்டேல்", "முருகேசன் ஹோட்டல்"], [], {}]],
        ]),
      );
    };

    const suggestions = await fetchTamilTransliterationSuggestions(
      "Murugesan hotel",
      new AbortController().signal,
      request,
    );

    expect(suggestions[0]).toBe("முருகேசன் ஹோட்டல்");
    expect(suggestions).toHaveLength(2);
    expect(new URL(requestUrl).searchParams.get("itc")).toBe("ta-t-i0-und");
    expect(new URL(requestUrl).searchParams.get("text")).toBe("Murugesan hotel");
  });
});
