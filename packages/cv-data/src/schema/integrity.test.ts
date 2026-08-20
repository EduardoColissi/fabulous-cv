import { describe, expect, it } from "vitest";
import { clone, cloneValidDataset } from "./__fixtures__/dataset";
import type { Dataset } from "./dataset";
import { datasetSchema } from "./dataset";
import {
  collectIntegrityIssues,
  integrityErrors,
  integrityWarnings,
  verifiabilityIndex,
} from "./integrity";

/** Reads an element the fixture is known to have, without a non-null assertion. */
const first = <T>(items: readonly T[] | undefined): T => {
  const item = items?.[0];
  if (item === undefined) throw new Error("fixture is missing an element");
  return item;
};

/** Parses a fixture that is expected to be valid, failing loudly if it is not. */
const asDataset = (input: unknown): Dataset => {
  const result = datasetSchema.safeParse(input);
  if (!result.success) {
    throw new Error(`fixture should parse: ${JSON.stringify(result.error.issues, null, 2)}`);
  }
  return result.data;
};

describe("the valid fixture", () => {
  it("parses cleanly", () => {
    const result = datasetSchema.safeParse(cloneValidDataset());
    if (!result.success) {
      throw new Error(`fixture should be valid: ${JSON.stringify(result.error.issues, null, 2)}`);
    }
    expect(result.success).toBe(true);
  });

  it("reports no integrity issues", () => {
    expect(collectIntegrityIssues(asDataset(cloneValidDataset()))).toEqual([]);
  });
});

describe("collectIntegrityIssues", () => {
  it("catches an evidence reference that points nowhere", () => {
    const data = cloneValidDataset();
    first(data.skills).evidence = ["ev_does-not-exist"];

    const result = datasetSchema.safeParse(data);
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.message.includes("ev_does-not-exist"));
      expect(issue?.path).toEqual(["skills", 0, "evidence", 0]);
    }
  });

  it("catches a skill reference that points nowhere", () => {
    const data = cloneValidDataset();
    first(data.experiences).stack = ["sk_does-not-exist"];

    const result = datasetSchema.safeParse(data);
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.message.includes("sk_does-not-exist"));
      expect(issue?.path).toEqual(["experiences", 0, "stack", 0]);
    }
  });

  it("catches a duplicate id", () => {
    const data = cloneValidDataset();
    data.skills.push(clone(first(data.skills)));

    const result = datasetSchema.safeParse(data);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.message.includes("declared more than once"))).toBe(
        true
      );
    }
  });

  it("reports evidence declared and never referenced as a warning, not an error", () => {
    const data = cloneValidDataset();
    first(data.skills).evidence = [];
    first(data.projects).evidence = [];

    // Must stay parseable: the evidence registry is written in one commit and
    // the claims that cite it in the next, so this state is normal work.
    const parsed = asDataset(data);

    const issues = collectIntegrityIssues(parsed);
    const orphan = integrityWarnings(issues).find((i) => i.kind === "orphan-evidence");
    expect(orphan?.path).toEqual(["evidence", 0]);
    expect(integrityErrors(issues)).toEqual([]);
  });

  it("catches a slug shared by an experience and a project", () => {
    const data = cloneValidDataset();
    first(data.projects).slug = first(data.experiences).slug;

    const result = datasetSchema.safeParse(data);
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.message.includes("both an experience"));
      expect(issue?.path).toEqual(["projects", 0, "slug"]);
    }
  });

  it("catches long text left identical in both languages", () => {
    const data = cloneValidDataset();
    const experience = first(data.experiences);
    experience.summary.en = experience.summary.pt;

    const result = datasetSchema.safeParse(data);
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.message.includes("never translated"));
      expect(issue?.path).toEqual(["experiences", 0, "summary"]);
    }
  });

  it("does not flag short text that legitimately matches across languages", () => {
    const data = cloneValidDataset();
    // "Widget" and other proper nouns are identical by nature; only long prose
    // is suspicious. The headline is short, so an identical pair is fine.
    first(data.projects).headline = { pt: "Ferramenta", en: "Ferramenta" };

    expect(datasetSchema.safeParse(data).success).toBe(true);
  });
});

describe("verifiabilityIndex", () => {
  it("scores a fully public claim at 1", () => {
    const data = cloneValidDataset();
    first(first(data.experiences).claims).evidence = ["ev_widget-repo"];

    const index = verifiabilityIndex(asDataset(data));
    expect(index.totalClaims).toBe(1);
    expect(index.score).toBe(1);
    expect(index.publiclyBackedClaims).toBe(1);
    expect(index.unbackedClaims).toBe(0);
  });

  it("scores a claim with no evidence at 0 and counts it as unbacked", () => {
    const index = verifiabilityIndex(asDataset(cloneValidDataset()));
    expect(index.totalClaims).toBe(1);
    expect(index.score).toBe(0);
    expect(index.unbackedClaims).toBe(1);
    expect(index.byTier.none).toBe(1);
  });

  it("counts only the best evidence of a claim, so weak links cannot be stacked", () => {
    const data = cloneValidDataset();
    data.evidence?.push({
      id: "ev_manager",
      kind: "reference",
      label: { pt: "Referência do gestor", en: "Manager reference" },
      verifiability: "attested",
      capturedAt: "2026-08-20",
      detail: {
        pt: "Gestor direto na Acme, contato mediante solicitação por e-mail.",
        en: "Direct manager at Acme, contactable on request by email.",
      },
    });
    first(first(data.experiences).claims).evidence = ["ev_manager", "ev_widget-repo"];

    const index = verifiabilityIndex(asDataset(data));
    // Public (1.0) wins over attested (0.4); the two do not add up.
    expect(index.score).toBe(1);
    expect(index.byTier.public).toBe(1);
    expect(index.byTier.attested).toBe(0);
  });

  it("averages across claims rather than rewarding volume", () => {
    const data = cloneValidDataset();
    const experience = first(data.experiences);
    const backed = clone(first(experience.claims));
    backed.id = "cl_second";
    backed.evidence = ["ev_widget-repo"];
    experience.claims.push(backed);

    const index = verifiabilityIndex(asDataset(data));
    expect(index.totalClaims).toBe(2);
    expect(index.score).toBe(0.5);
  });
});
