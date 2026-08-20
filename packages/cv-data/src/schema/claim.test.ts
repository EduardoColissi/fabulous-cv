import { describe, expect, it } from "vitest";
import { claimSchema } from "./claim";

const statement = {
  pt: "Reduzi o tempo de build da pipeline de 12 para 3 minutos",
  en: "Cut the pipeline build time from 12 to 3 minutes",
};

const method = {
  pt: "Média de dez execuções da pipeline antes e depois da mudança de cache",
  en: "Mean of ten pipeline runs before and after the cache change",
};

describe("claimSchema", () => {
  it("accepts a measured claim with metric and evidence", () => {
    const result = claimSchema.safeParse({
      id: "cl_build-time",
      statement,
      confidence: "measured",
      metric: { value: 3, unit: "min", baseline: 12, method },
      evidence: ["ev_pipeline-pr"],
    });
    expect(result.success).toBe(true);
  });

  it("rejects a measured claim with no metric", () => {
    const result = claimSchema.safeParse({
      id: "cl_build-time",
      statement,
      confidence: "measured",
      evidence: ["ev_pipeline-pr"],
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === "metric")).toBe(true);
    }
  });

  it("rejects a metric with no stated method", () => {
    const result = claimSchema.safeParse({
      id: "cl_build-time",
      statement,
      confidence: "measured",
      metric: { value: 3, unit: "min", baseline: 12 },
      evidence: ["ev_pipeline-pr"],
    });
    expect(result.success).toBe(false);
  });

  it("rejects a measured or estimated claim with no evidence", () => {
    for (const level of ["measured", "estimated"]) {
      const result = claimSchema.safeParse({
        id: "cl_build-time",
        statement,
        confidence: level,
        ...(level === "measured" ? { metric: { value: 3, unit: "min", method } } : {}),
        evidence: [],
      });
      expect(result.success, `expected ${level} with no evidence to be rejected`).toBe(false);
    }
  });

  it("accepts a qualitative claim with no evidence, since it claims no number", () => {
    const result = claimSchema.safeParse({
      id: "cl_mentoring",
      statement: {
        pt: "Acompanhei a integração de dois desenvolvedores no time",
        en: "Supported two developers through their onboarding",
      },
      confidence: "qualitative",
    });
    expect(result.success).toBe(true);
  });

  it("accepts an estimated claim carrying the number it estimates", () => {
    // An estimate is still a number. Barring it would push "roughly 30% less
    // deploy time" into free text inside the statement, which is precisely what
    // the schema exists to prevent; `method` is what keeps it honest.
    const result = claimSchema.safeParse({
      id: "cl_deploy-time",
      statement: {
        pt: "Reduzi o tempo de deploy em cerca de 30%",
        en: "Cut deploy time by roughly 30%",
      },
      confidence: "estimated",
      metric: {
        value: 30,
        unit: "%",
        method: {
          pt: "Comparação dos registros da pipeline antes e depois, sem instrumentação dedicada",
          en: "Compared pipeline logs before and after, with no dedicated instrumentation",
        },
      },
      evidence: ["ev_pipeline-pr"],
    });
    expect(result.success).toBe(true);
  });

  it("rejects a qualitative claim that smuggles in a metric", () => {
    const result = claimSchema.safeParse({
      id: "cl_mentoring",
      statement,
      confidence: "qualitative",
      metric: { value: 2, unit: "devs", method },
    });
    expect(result.success).toBe(false);
  });

  it("defaults evidence and skills to empty arrays", () => {
    const result = claimSchema.safeParse({
      id: "cl_mentoring",
      statement,
      confidence: "qualitative",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.evidence).toEqual([]);
      expect(result.data.skills).toEqual([]);
    }
  });

  it("rejects a statement too short to say anything", () => {
    const result = claimSchema.safeParse({
      id: "cl_short",
      statement: { pt: "Fiz", en: "Did" },
      confidence: "qualitative",
    });
    expect(result.success).toBe(false);
  });
});
