import { describe, expect, it } from "vitest";
import {
  filterEmojiCatalog,
  normalizeEmojiInput,
} from "./emoji";

describe("filterEmojiCatalog", () => {
  it("returns the full catalog when the query is empty", () => {
    expect(filterEmojiCatalog("").length).toBeGreaterThan(40);
  });

  it("matches keywords case-insensitively", () => {
    const matches = filterEmojiCatalog("ROCKET");
    expect(matches.some((entry) => entry.emoji === "🚀")).toBe(true);
  });

  it("matches partial keywords", () => {
    const matches = filterEmojiCatalog("sec");
    expect(matches.some((entry) => entry.emoji === "🔒")).toBe(true);
  });

  it("accepts a pasted emoji even when it is not in the catalog", () => {
    const matches = filterEmojiCatalog("🧿");
    expect(matches).toEqual([{ emoji: "🧿", keywords: [] }]);
  });
});

describe("normalizeEmojiInput", () => {
  it("accepts a single emoji grapheme", () => {
    expect(normalizeEmojiInput("🚀")).toBe("🚀");
  });

  it("rejects words and multi-emoji strings", () => {
    expect(normalizeEmojiInput("rocket")).toBeNull();
    expect(normalizeEmojiInput("🚀🔥")).toBeNull();
  });
});
