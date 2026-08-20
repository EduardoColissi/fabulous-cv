import { describe, expect, it } from "vitest";
import { claimId, evidenceId, isoDate, isoMonth, localized, period, slug, t } from "./primitives";

describe("localized", () => {
  it("accepts text present in both languages", () => {
    const result = localized().safeParse({ pt: "Desenvolvedor", en: "Developer" });
    expect(result.success).toBe(true);
  });

  it("rejects a missing translation", () => {
    expect(localized().safeParse({ pt: "Desenvolvedor" }).success).toBe(false);
  });

  it("rejects an empty translation", () => {
    expect(localized().safeParse({ pt: "Desenvolvedor", en: "" }).success).toBe(false);
  });

  it("rejects whitespace posing as a translation", () => {
    expect(localized().safeParse({ pt: "Desenvolvedor", en: "   " }).success).toBe(false);
  });

  it("rejects uppercase code markers left behind", () => {
    for (const marker of ["TODO", "TBD", "FIXME", "XXX"]) {
      const result = localized().safeParse({ pt: `Escrever depois ${marker}`, en: "Developer" });
      expect(result.success, `expected ${marker} to be rejected`).toBe(false);
    }
  });

  it("rejects lorem ipsum in any casing", () => {
    expect(localized().safeParse({ pt: "Lorem Ipsum dolor", en: "Developer" }).success).toBe(false);
  });

  it("accepts the Portuguese word 'todo', which is not a placeholder", () => {
    // Guards the deliberate case sensitivity of the placeholder check: matching
    // "todo" case insensitively would reject ordinary Portuguese prose.
    const result = localized().safeParse({
      pt: "Conduzi todo o processo de migração",
      en: "Led the whole migration process",
    });
    expect(result.success).toBe(true);
  });

  it("enforces the minimum length per language", () => {
    expect(localized(40).safeParse({ pt: "curto", en: "short" }).success).toBe(false);
  });

  it("reads one side with t()", () => {
    const value = { pt: "Olá", en: "Hello" };
    expect(t(value, "pt")).toBe("Olá");
    expect(t(value, "en")).toBe("Hello");
  });
});

describe("dates", () => {
  it("accepts a well-formed month", () => {
    expect(isoMonth.safeParse("2026-08").success).toBe(true);
  });

  it("rejects an impossible month", () => {
    expect(isoMonth.safeParse("2026-13").success).toBe(false);
  });

  it("rejects a full date where a month is expected", () => {
    expect(isoMonth.safeParse("2026-08-20").success).toBe(false);
  });

  it("accepts a well-formed date", () => {
    expect(isoDate.safeParse("2026-08-20").success).toBe(true);
  });

  it("rejects an impossible day", () => {
    expect(isoDate.safeParse("2026-08-32").success).toBe(false);
  });
});

describe("period", () => {
  it("accepts a closed period", () => {
    expect(period.safeParse({ start: "2024-01", end: "2026-08" }).success).toBe(true);
  });

  it("accepts an ongoing period", () => {
    expect(period.safeParse({ start: "2024-01", end: null }).success).toBe(true);
  });

  it("accepts a period that starts and ends in the same month", () => {
    expect(period.safeParse({ start: "2024-01", end: "2024-01" }).success).toBe(true);
  });

  it("rejects an inverted period", () => {
    const result = period.safeParse({ start: "2026-08", end: "2024-01" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["end"]);
    }
  });

  it("rejects a missing end, which must be null rather than absent", () => {
    expect(period.safeParse({ start: "2024-01" }).success).toBe(false);
  });
});

describe("identifiers", () => {
  it("accepts a well-formed prefixed id", () => {
    expect(evidenceId.safeParse("ev_sigee-audit-pr").success).toBe(true);
    expect(claimId.safeParse("cl_build-time").success).toBe(true);
  });

  it("rejects the wrong prefix", () => {
    expect(evidenceId.safeParse("cl_build-time").success).toBe(false);
  });

  it("rejects uppercase and underscores inside the slug", () => {
    expect(evidenceId.safeParse("ev_SigeeAudit").success).toBe(false);
    expect(evidenceId.safeParse("ev_sigee_audit").success).toBe(false);
  });

  it("rejects a bare slug with no prefix", () => {
    expect(evidenceId.safeParse("sigee-audit").success).toBe(false);
  });

  it("accepts a kebab-case slug and rejects a malformed one", () => {
    expect(slug.safeParse("hub-ia").success).toBe(true);
    expect(slug.safeParse("Hub-IA").success).toBe(false);
    expect(slug.safeParse("hub--ia").success).toBe(false);
    expect(slug.safeParse("-hub").success).toBe(false);
  });
});
