import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as esbuild from "esbuild";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const outfileDir = join(new URL(".", import.meta.url).pathname, ".bundle");
await mkdir(outfileDir, { recursive: true });
const outfile = join(outfileDir, "exports.mjs");

await esbuild.build({
  entryPoints: [new URL("./exports.ts", import.meta.url).pathname],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile,
  packages: "external",
});

const { parseModerationResult, prepareModerationContent } = await import(
  pathToFileURL(outfile).href
);

const validNone = {
  isViolation: false,
  category: "none",
  severity: "low",
  confidence: 0.91,
  explanation: "Ordinary workplace conversation.",
  evidence: [],
  requiresHumanReview: false,
};

describe("moderation schema", () => {
  it("accepts a non-violation", () => {
    const parsed = parseModerationResult(validNone);
    assert.equal(parsed.ok, true);
    if (parsed.ok) {
      assert.equal(parsed.result.category, "none");
      assert.equal(parsed.result.isViolation, false);
    }
  });

  it("accepts a violation and forces review for threats", () => {
    const parsed = parseModerationResult({
      isViolation: true,
      category: "threat",
      severity: "high",
      confidence: 0.88,
      explanation: "Direct threat of harm.",
      evidence: ["I will hurt you"],
      requiresHumanReview: false,
    });
    assert.equal(parsed.ok, true);
    if (parsed.ok) assert.equal(parsed.result.requiresHumanReview, true);
  });

  it("requires review when confidence is below 0.6", () => {
    const parsed = parseModerationResult({ ...validNone, confidence: 0.42 });
    assert.equal(parsed.ok, true);
    if (parsed.ok) assert.equal(parsed.result.requiresHumanReview, true);
  });

  it("rejects missing output", () => {
    assert.equal(parseModerationResult(undefined).ok, false);
  });

  it("rejects an unknown category", () => {
    assert.equal(
      parseModerationResult({ ...validNone, category: "violence" }).ok,
      false,
    );
  });

  it("rejects confidence outside 0 to 1", () => {
    const parsed = parseModerationResult({ ...validNone, confidence: 1.4 });
    assert.equal(parsed.ok, false);
  });

  it("rejects a violation marked as none", () => {
    assert.equal(
      parseModerationResult({
        ...validNone,
        isViolation: true,
        category: "none",
      }).ok,
      false,
    );
  });

  it("rejects a non-violation with a violation category", () => {
    assert.equal(
      parseModerationResult({
        ...validNone,
        isViolation: false,
        category: "spam",
      }).ok,
      false,
    );
  });

  it("rejects extra fields", () => {
    assert.equal(
      parseModerationResult({ ...validNone, deleteMessage: true }).ok,
      false,
    );
  });
});

describe("moderation input", () => {
  it("rejects empty and editor-empty content", () => {
    assert.equal(prepareModerationContent("").ok, false);
    assert.equal(prepareModerationContent("   ").ok, false);
    assert.equal(prepareModerationContent("<p><br></p>").ok, false);
  });

  it("reads editor html as text", () => {
    const prepared = prepareModerationContent("<p>Hello&nbsp;team</p>");
    assert.equal(prepared.ok, true);
    if (prepared.ok) assert.equal(prepared.content, "Hello team");
  });

  it("rejects content that is too long", () => {
    assert.equal(prepareModerationContent("a".repeat(6001)).ok, false);
  });
});
