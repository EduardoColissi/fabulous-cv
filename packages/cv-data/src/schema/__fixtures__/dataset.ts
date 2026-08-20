import type { z } from "zod";
import type { datasetShape } from "../dataset";

/** The pre-parse shape: optional fields and defaults are still optional here. */
export type DatasetInput = z.input<typeof datasetShape>;

/**
 * A minimal dataset that satisfies every rule.
 *
 * Tests clone it and break exactly one thing, so a failure names the rule that
 * caught it instead of a pile of unrelated issues.
 *
 * Typed as `z.input` rather than inferred from the literal: the literal type
 * would omit every field the fixture happens not to set, and a test that wants
 * to set one would not type-check.
 */
export const validDatasetInput: DatasetInput = {
  meta: {
    canonicalUrl: "https://example.dev",
    updatedAt: "2026-08-20",
    schemaVersion: 1,
  },
  profile: {
    name: "Test Person",
    headline: { pt: "Desenvolvedor full-stack", en: "Full-stack developer" },
    summary: {
      pt: "Desenvolvedor full-stack com foco em TypeScript, Next.js e arquitetura de sistemas.",
      en: "Full-stack developer focused on TypeScript, Next.js and distributed systems design.",
    },
    location: { city: "Porto Alegre", country: "BR", remote: true },
    email: "test@example.dev",
    links: [{ label: "GitHub", url: "https://github.com/example" }],
    availability: "open",
  },
  experiences: [
    {
      slug: "acme",
      organization: "Acme",
      role: { pt: "Desenvolvedor de software", en: "Software developer" },
      employmentType: "full_time",
      location: { city: "Porto Alegre", country: "BR", remote: false },
      period: { start: "2024-01", end: null },
      summary: {
        pt: "Responsável pela plataforma de inventário, do backend à interface.",
        en: "Owned the inventory platform, from the backend through to the interface.",
      },
      claims: [
        {
          id: "cl_auth-migration",
          statement: {
            pt: "Conduzi todo o processo de migração da autenticação",
            en: "Led the whole authentication migration process",
          },
          confidence: "qualitative",
        },
      ],
      stack: ["sk_typescript"],
      confidential: false,
    },
  ],
  projects: [
    {
      slug: "widget",
      name: "Widget",
      kind: "tool",
      headline: { pt: "Ferramenta de linha de comando", en: "Command line tool" },
      problem: {
        pt: "Os relatórios mensais eram montados à mão, planilha por planilha.",
        en: "Monthly reports were assembled by hand, one spreadsheet at a time.",
      },
      solution: {
        pt: "Uma ferramenta que lê os extratos e emite o relatório consolidado.",
        en: "A tool that reads the statements and emits the consolidated report.",
      },
      outcome: {
        pt: "O fechamento mensal deixou de ocupar uma tarde inteira.",
        en: "Monthly closing no longer takes up an entire afternoon.",
      },
      period: { start: "2025-03", end: "2025-06" },
      status: "live",
      stack: ["sk_typescript"],
      claims: [],
      evidence: ["ev_widget-repo"],
      links: { repository: "https://github.com/example/widget" },
    },
  ],
  skills: [
    {
      id: "sk_typescript",
      name: "TypeScript",
      aliases: ["TS", "Typescript"],
      category: "language",
      level: "advanced",
      since: "2020-01",
      lastUsed: "2026-08",
      evidence: ["ev_widget-repo"],
    },
  ],
  education: [],
  credentials: [],
  languages: [{ code: "pt", name: { pt: "Português", en: "Portuguese" }, proficiency: "native" }],
  evidence: [
    {
      id: "ev_widget-repo",
      kind: "repository",
      label: { pt: "Repositório do Widget", en: "Widget repository" },
      url: "https://github.com/example/widget",
      verifiability: "public",
      capturedAt: "2026-08-20",
    },
  ],
  llms: {
    intro: {
      pt: "Currículo técnico publicado como dados estruturados e legíveis por máquina, com evidência verificável.",
      en: "Technical CV published as structured, machine-readable data with verifiable evidence attached.",
    },
    entries: [
      {
        path: "/pt",
        title: { pt: "Currículo completo", en: "Full CV" },
        why: { pt: "Todo o conteúdo em uma página", en: "Every section on one page" },
      },
    ],
  },
};

/**
 * Deep clone so a test can mutate freely without leaking into the next one.
 *
 * JSON round-trip rather than `structuredClone`: the package compiles with
 * `lib: ["ES2022"]` and no ambient types, so no host global is in scope — which
 * is the same constraint that keeps this package runnable everywhere. The
 * fixture is plain JSON data, so the round-trip is lossless.
 */
export const cloneValidDataset = (): DatasetInput => clone(validDatasetInput);

/** Structural copy of any plain-data value, for tests that duplicate an entry. */
export const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
