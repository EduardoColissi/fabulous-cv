import { describe, expect, it } from "vitest";
import { llmsCurationSchema } from "./dataset";
import { credentialSchema, languageSchema } from "./education";
import { experienceSchema } from "./experience";
import { locationSchema } from "./location";
import { skillSchema } from "./skill";

const localized = (pt: string, en: string) => ({ pt, en });

describe("skillSchema", () => {
  const base = {
    id: "sk_typescript",
    name: "TypeScript",
    category: "language",
    level: "advanced",
    since: "2020-01",
    lastUsed: "2026-08",
  };

  it("accepts a well-formed skill and defaults its arrays", () => {
    const result = skillSchema.safeParse(base);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.aliases).toEqual([]);
      expect(result.data.evidence).toEqual([]);
    }
  });

  it("rejects a skill last used before it was first used", () => {
    const result = skillSchema.safeParse({ ...base, since: "2026-08", lastUsed: "2020-01" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["lastUsed"]);
    }
  });

  it("accepts a skill first and last used in the same month", () => {
    expect(skillSchema.safeParse({ ...base, since: "2026-08", lastUsed: "2026-08" }).success).toBe(
      true
    );
  });

  it("rejects an unknown category", () => {
    expect(skillSchema.safeParse({ ...base, category: "vibes" }).success).toBe(false);
  });
});

describe("credentialSchema", () => {
  const base = {
    name: "AWS Certified Developer",
    issuer: "Amazon Web Services",
    issuedAt: "2025-03",
    expiresAt: null,
  };

  it("accepts a credential that does not expire", () => {
    expect(credentialSchema.safeParse(base).success).toBe(true);
  });

  it("rejects a credential that expires before it was issued", () => {
    const result = credentialSchema.safeParse({ ...base, expiresAt: "2024-01" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["expiresAt"]);
    }
  });

  it("rejects a missing expiry, which must be null rather than absent", () => {
    const { expiresAt: _omitted, ...withoutExpiry } = base;
    expect(credentialSchema.safeParse(withoutExpiry).success).toBe(false);
  });
});

describe("locationSchema", () => {
  it("accepts an uppercase alpha-2 country", () => {
    expect(
      locationSchema.safeParse({ city: "Porto Alegre", country: "BR", remote: false }).success
    ).toBe(true);
  });

  it("rejects a lowercase country code", () => {
    expect(
      locationSchema.safeParse({ city: "Porto Alegre", country: "br", remote: false }).success
    ).toBe(false);
  });

  it("rejects a country name where a code is expected", () => {
    expect(
      locationSchema.safeParse({ city: "Porto Alegre", country: "Brazil", remote: false }).success
    ).toBe(false);
  });
});

describe("languageSchema", () => {
  it("rejects a language code that is not ISO 639-1", () => {
    const result = languageSchema.safeParse({
      code: "por",
      name: localized("Português", "Portuguese"),
      proficiency: "native",
    });
    expect(result.success).toBe(false);
  });
});

describe("llmsCurationSchema", () => {
  const intro = localized(
    "Currículo técnico publicado como dados estruturados e legíveis por máquina, com evidência.",
    "Technical CV published as structured, machine-readable data with verifiable evidence."
  );

  it("rejects an entry path that is not site-absolute", () => {
    const result = llmsCurationSchema.safeParse({
      intro,
      entries: [
        {
          path: "pt/curriculo",
          title: localized("Currículo", "CV"),
          why: localized("Tudo", "All"),
        },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an empty index, which would defeat the point of curating it", () => {
    expect(llmsCurationSchema.safeParse({ intro, entries: [] }).success).toBe(false);
  });
});

describe("experienceSchema", () => {
  const base = {
    slug: "acme",
    organization: "Acme",
    role: localized("Desenvolvedor de software", "Software developer"),
    employmentType: "full_time",
    location: { city: "Porto Alegre", country: "BR", remote: false },
    period: { start: "2024-01", end: null },
    summary: localized(
      "Responsável pela plataforma de inventário, do backend à interface.",
      "Owned the inventory platform, from the backend through to the interface."
    ),
    claims: [
      {
        id: "cl_auth-migration",
        statement: localized(
          "Conduzi todo o processo de migração da autenticação",
          "Led the whole authentication migration process"
        ),
        confidence: "qualitative",
      },
    ],
  };

  const narrative = localized(
    `Um estudo de caso longo o suficiente para satisfazer o mínimo de duzentos caracteres exigido
     pelo schema, descrevendo o contexto, as restrições encontradas e as decisões tomadas ao longo
     da entrega, com o detalhe que uma narrativa carrega.`,
    `A case study long enough to satisfy the two hundred character minimum the schema demands,
     covering the context, the constraints that showed up and the decisions taken along the way,
     with the level of detail a narrative carries.`
  );

  it("rejects an experience with no claims", () => {
    expect(experienceSchema.safeParse({ ...base, claims: [] }).success).toBe(false);
  });

  it("accepts a narrative on non-confidential work", () => {
    expect(experienceSchema.safeParse({ ...base, narrative }).success).toBe(true);
  });

  it("rejects a narrative on confidential work", () => {
    const result = experienceSchema.safeParse({ ...base, confidential: true, narrative });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["narrative"]);
    }
  });

  it("accepts confidential work with no narrative", () => {
    expect(experienceSchema.safeParse({ ...base, confidential: true }).success).toBe(true);
  });
});
