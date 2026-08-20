import { describe, expect, it } from "vitest";
import { evidenceSchema, VERIFIABILITY_WEIGHT } from "./evidence";

const base = {
  id: "ev_sigee-audit-pr",
  kind: "pull_request",
  label: { pt: "PR da trilha de auditoria", en: "Audit trail pull request" },
  capturedAt: "2026-08-20",
} as const;

describe("evidenceSchema", () => {
  it("accepts public evidence carrying a url", () => {
    const result = evidenceSchema.safeParse({
      ...base,
      verifiability: "public",
      url: "https://github.com/EduardoColissi/fabulous-cv/pull/1",
    });
    expect(result.success).toBe(true);
  });

  it("rejects public evidence with no url", () => {
    const result = evidenceSchema.safeParse({ ...base, verifiability: "public" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["url"]);
    }
  });

  it("rejects a malformed url", () => {
    const result = evidenceSchema.safeParse({
      ...base,
      verifiability: "public",
      url: "not-a-url",
    });
    expect(result.success).toBe(false);
  });

  it("accepts gated evidence that states how it can be verified", () => {
    const result = evidenceSchema.safeParse({
      ...base,
      verifiability: "gated",
      detail: {
        pt: "Repositório corporativo privado; acesso mediante solicitação ao gestor.",
        en: "Private corporate repository; access on request through the manager.",
      },
    });
    expect(result.success).toBe(true);
  });

  it("rejects non-public evidence with no stated reason", () => {
    for (const level of ["gated", "attested", "self_reported"]) {
      const result = evidenceSchema.safeParse({ ...base, verifiability: level });
      expect(result.success, `expected ${level} without detail to be rejected`).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.path).toEqual(["detail"]);
      }
    }
  });

  it("rejects an unknown field", () => {
    const result = evidenceSchema.safeParse({
      ...base,
      verifiability: "public",
      url: "https://example.com",
      reason: "typo for detail",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an unknown kind", () => {
    const result = evidenceSchema.safeParse({
      ...base,
      kind: "tweet",
      verifiability: "public",
      url: "https://example.com",
    });
    expect(result.success).toBe(false);
  });
});

describe("VERIFIABILITY_WEIGHT", () => {
  it("scores only public evidence in full and self-reported at zero", () => {
    expect(VERIFIABILITY_WEIGHT.public).toBe(1);
    expect(VERIFIABILITY_WEIGHT.self_reported).toBe(0);
  });

  it("ranks the levels monotonically", () => {
    expect(VERIFIABILITY_WEIGHT.public).toBeGreaterThan(VERIFIABILITY_WEIGHT.gated);
    expect(VERIFIABILITY_WEIGHT.gated).toBeGreaterThan(VERIFIABILITY_WEIGHT.attested);
    expect(VERIFIABILITY_WEIGHT.attested).toBeGreaterThan(VERIFIABILITY_WEIGHT.self_reported);
  });
});
