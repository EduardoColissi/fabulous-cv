import type { Claim } from "./claim";
import type { Dataset } from "./dataset";
import { VERIFIABILITY_WEIGHT, type Verifiability } from "./evidence";

/* -------------------------------------------------------------------------- */
/* Integrity                                                                   */
/* -------------------------------------------------------------------------- */

export type IntegrityIssueKind =
  | "dangling-evidence"
  | "dangling-skill"
  | "duplicate-id"
  | "orphan-evidence"
  | "slug-collision"
  | "untranslated";

export type IntegritySeverity = "error" | "warning";

/**
 * Which rules are fatal, and which only deserve a mention.
 *
 * `orphan-evidence` is a warning on purpose. Cataloguing the evidence registry
 * before wiring it to claims is the order of work the plan prescribes — the
 * registry lands in one commit and the experiences that cite it in the next.
 * Making it fatal would mean the first of those two commits can never be green,
 * which would push the author to write both at once or to disable the check.
 */
const SEVERITY: Readonly<Record<IntegrityIssueKind, IntegritySeverity>> = Object.freeze({
  "dangling-evidence": "error",
  "dangling-skill": "error",
  "duplicate-id": "error",
  "orphan-evidence": "warning",
  "slug-collision": "error",
  untranslated: "error",
});

export type IntegrityIssue = {
  kind: IntegrityIssueKind;
  severity: IntegritySeverity;
  message: string;
  path: (string | number)[];
};

const issue = (
  kind: IntegrityIssueKind,
  message: string,
  path: (string | number)[]
): IntegrityIssue => ({ kind, severity: SEVERITY[kind], message, path });

/** The issues that must fail a build. */
export const integrityErrors = (issues: readonly IntegrityIssue[]): IntegrityIssue[] =>
  issues.filter((item) => item.severity === "error");

/** The issues worth surfacing without blocking anything. */
export const integrityWarnings = (issues: readonly IntegrityIssue[]): IntegrityIssue[] =>
  issues.filter((item) => item.severity === "warning");

/** Every claim in the dataset, wherever it lives, with the path that reaches it. */
function* walkClaims(dataset: Dataset): Generator<{ claim: Claim; path: (string | number)[] }> {
  for (const [i, experience] of dataset.experiences.entries()) {
    for (const [j, claim] of experience.claims.entries()) {
      yield { claim, path: ["experiences", i, "claims", j] };
    }
  }
  for (const [i, project] of dataset.projects.entries()) {
    for (const [j, claim] of project.claims.entries()) {
      yield { claim, path: ["projects", i, "claims", j] };
    }
  }
}

/** Every place an evidence id may be referenced, with its path. */
function* walkEvidenceRefs(dataset: Dataset): Generator<{ id: string; path: (string | number)[] }> {
  for (const { claim, path } of walkClaims(dataset)) {
    for (const [k, id] of claim.evidence.entries()) {
      yield { id, path: [...path, "evidence", k] };
    }
  }
  for (const [i, skill] of dataset.skills.entries()) {
    for (const [k, id] of skill.evidence.entries()) {
      yield { id, path: ["skills", i, "evidence", k] };
    }
  }
  for (const [i, project] of dataset.projects.entries()) {
    for (const [k, id] of project.evidence.entries()) {
      yield { id, path: ["projects", i, "evidence", k] };
    }
  }
  for (const [i, item] of dataset.education.entries()) {
    for (const [k, id] of item.evidence.entries()) {
      yield { id, path: ["education", i, "evidence", k] };
    }
  }
  for (const [i, item] of dataset.credentials.entries()) {
    for (const [k, id] of item.evidence.entries()) {
      yield { id, path: ["credentials", i, "evidence", k] };
    }
  }
}

/** Every place a skill id may be referenced, with its path. */
function* walkSkillRefs(dataset: Dataset): Generator<{ id: string; path: (string | number)[] }> {
  for (const { claim, path } of walkClaims(dataset)) {
    for (const [k, id] of claim.skills.entries()) {
      yield { id, path: [...path, "skills", k] };
    }
  }
  for (const [i, experience] of dataset.experiences.entries()) {
    for (const [k, id] of experience.stack.entries()) {
      yield { id, path: ["experiences", i, "stack", k] };
    }
  }
  for (const [i, project] of dataset.projects.entries()) {
    for (const [k, id] of project.stack.entries()) {
      yield { id, path: ["projects", i, "stack", k] };
    }
  }
}

const MIN_LENGTH_FOR_TRANSLATION_CHECK = 40;

const isLocalizedText = (value: unknown): value is { pt: string; en: string } => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  if (keys.length !== 2 || !keys.includes("pt") || !keys.includes("en")) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.pt === "string" && typeof candidate.en === "string";
};

/**
 * Long text identical in both languages is a translation that never happened.
 *
 * Short strings are exempt: proper nouns and terms like "Backend" or "DevOps"
 * legitimately match across languages, and flagging them would train us to
 * ignore the check.
 */
function* walkUntranslated(
  value: unknown,
  path: (string | number)[]
): Generator<(string | number)[]> {
  if (isLocalizedText(value)) {
    if (value.pt.length >= MIN_LENGTH_FOR_TRANSLATION_CHECK && value.pt === value.en) {
      yield path;
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const [i, item] of value.entries()) yield* walkUntranslated(item, [...path, i]);
    return;
  }
  if (typeof value === "object" && value !== null) {
    for (const [key, item] of Object.entries(value)) yield* walkUntranslated(item, [...path, key]);
  }
}

function duplicates(ids: readonly string[]): string[] {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) repeated.add(id);
    seen.add(id);
  }
  return [...repeated];
}

/**
 * Every referential rule the shape schema cannot express.
 *
 * Pure and dependency-free so it runs identically in the schema refinement, in
 * a test and in the CI validation script.
 */
export function collectIntegrityIssues(dataset: Dataset): IntegrityIssue[] {
  const issues: IntegrityIssue[] = [];

  const evidenceIds = new Set(dataset.evidence.map((item) => item.id as string));
  const skillIds = new Set(dataset.skills.map((item) => item.id as string));

  // 1. Evidence references that point nowhere.
  const referencedEvidence = new Set<string>();
  for (const { id, path } of walkEvidenceRefs(dataset)) {
    referencedEvidence.add(id);
    if (!evidenceIds.has(id)) {
      issues.push(
        issue(
          "dangling-evidence",
          `evidence "${id}" is referenced but not declared in the evidence registry`,
          path
        )
      );
    }
  }

  // 2. Skill references that point nowhere.
  for (const { id, path } of walkSkillRefs(dataset)) {
    if (!skillIds.has(id)) {
      issues.push(
        issue(
          "dangling-skill",
          `skill "${id}" is referenced but not declared in the skill catalogue`,
          path
        )
      );
    }
  }

  // 3. Duplicate ids, which would make a reference ambiguous.
  for (const [field, ids] of [
    ["evidence", dataset.evidence.map((item) => item.id as string)],
    ["skills", dataset.skills.map((item) => item.id as string)],
    ["claims", [...walkClaims(dataset)].map(({ claim }) => claim.id as string)],
  ] as const) {
    for (const id of duplicates(ids)) {
      issues.push(issue("duplicate-id", `id "${id}" is declared more than once`, [field]));
    }
  }

  // 4. Evidence declared and never used. A warning, not an error: the registry
  //    is written before the claims that cite it, so this state is normal work
  //    in progress. It still deserves a mention — it means either a claim is
  //    missing its backing or the registry is carrying dead weight.
  for (const [i, item] of dataset.evidence.entries()) {
    if (!referencedEvidence.has(item.id as string)) {
      issues.push(
        issue("orphan-evidence", `evidence "${item.id}" is declared but never referenced`, [
          "evidence",
          i,
        ])
      );
    }
  }

  // 5. Slugs colliding across experiences and projects: they share the virtual
  //    filesystem namespace, so `cat experience/foo.md` would become ambiguous.
  const experienceSlugs = new Set(dataset.experiences.map((item) => item.slug));
  for (const [i, project] of dataset.projects.entries()) {
    if (experienceSlugs.has(project.slug)) {
      issues.push(
        issue(
          "slug-collision",
          `slug "${project.slug}" is used by both an experience and a project`,
          ["projects", i, "slug"]
        )
      );
    }
  }
  for (const [field, slugs] of [
    ["experiences", dataset.experiences.map((item) => item.slug)],
    ["projects", dataset.projects.map((item) => item.slug)],
  ] as const) {
    for (const value of duplicates(slugs)) {
      issues.push(issue("slug-collision", `slug "${value}" is used more than once`, [field]));
    }
  }

  // 6. Long text that is byte-identical in both languages.
  for (const path of walkUntranslated(dataset, [])) {
    issues.push(
      issue(
        "untranslated",
        "long text is identical in both languages, which means it was never translated",
        path
      )
    );
  }

  return issues;
}

/* -------------------------------------------------------------------------- */
/* Verifiability index                                                         */
/* -------------------------------------------------------------------------- */

export type VerifiabilityIndex = {
  /** Weighted mean of each claim's best evidence, 0 to 1. */
  score: number;
  totalClaims: number;
  /** Claims backed by at least one piece of public evidence. */
  publiclyBackedClaims: number;
  /** Claims with no evidence at all. */
  unbackedClaims: number;
  /** How many claims have each level as their best available evidence. */
  byTier: Record<Verifiability | "none", number>;
};

/**
 * How much of this CV can actually be checked.
 *
 * Only the BEST evidence of each claim counts — five gated links do not add up
 * to one public one. A number that could be inflated by piling up unverifiable
 * references would measure effort, not verifiability, and the whole point of
 * publishing it is that it cannot be gamed.
 */
export function verifiabilityIndex(dataset: Dataset): VerifiabilityIndex {
  const levelById = new Map<string, Verifiability>(
    dataset.evidence.map((item) => [item.id as string, item.verifiability])
  );

  const byTier: Record<Verifiability | "none", number> = {
    public: 0,
    gated: 0,
    attested: 0,
    self_reported: 0,
    none: 0,
  };

  let total = 0;
  let weightSum = 0;

  for (const { claim } of walkClaims(dataset)) {
    total += 1;

    let best: Verifiability | "none" = "none";
    let bestWeight = 0;

    for (const id of claim.evidence) {
      const level = levelById.get(id as string);
      if (level === undefined) continue; // dangling: reported by collectIntegrityIssues
      const weight = VERIFIABILITY_WEIGHT[level];
      if (best === "none" || weight > bestWeight) {
        best = level;
        bestWeight = weight;
      }
    }

    byTier[best] += 1;
    weightSum += bestWeight;
  }

  return {
    score: total === 0 ? 0 : weightSum / total,
    totalClaims: total,
    publiclyBackedClaims: byTier.public,
    unbackedClaims: byTier.none,
    byTier,
  };
}
