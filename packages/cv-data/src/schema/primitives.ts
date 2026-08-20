import { z } from "zod";

/* -------------------------------------------------------------------------- */
/* Locales                                                                     */
/* -------------------------------------------------------------------------- */

export const LOCALES = ["pt", "en"] as const;

export const localeSchema = z.enum(LOCALES);
export type Locale = z.infer<typeof localeSchema>;

/* -------------------------------------------------------------------------- */
/* Localized text                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Filler that must never reach the published CV.
 *
 * Two patterns, deliberately with different case sensitivity:
 *
 * - "lorem ipsum" is filler in any casing.
 * - TODO / TBD / FIXME / XXX are matched UPPERCASE ONLY. Lowercase "todo" is an
 *   ordinary Portuguese word ("todo o time", "por todo lado"); matching it case
 *   insensitively would reject legitimate content and teach us to disable the
 *   check — which is worse than not having it.
 */
const PLACEHOLDER_PATTERNS = [/lorem ipsum/i, /\b(?:TODO|TBD|FIXME|XXX)\b/] as const;

const isPlaceholder = (value: string): boolean =>
  PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(value));

const writtenText = (min: number) =>
  z
    .string()
    .trim()
    .min(min)
    .refine((value) => !isPlaceholder(value), {
      message: "placeholder text is not publishable content",
    });

/**
 * Text that exists in BOTH languages, always.
 *
 * There is no fallback and no optional side. A missing translation is a
 * validation error, which makes it a red build — the only way "bilingual from
 * commit 1" survives the sixth month. Silent fallback would serve Portuguese to
 * a foreign recruiter and nobody would ever notice.
 *
 * @param min minimum length after trimming, per language.
 */
export const localized = (min = 1) =>
  z.strictObject({
    pt: writtenText(min),
    en: writtenText(min),
  });

export const localizedText = localized();
export type LocalizedText = z.infer<typeof localizedText>;

/** Reads one side of a localized value. */
export const t = (value: LocalizedText, locale: Locale): string => value[locale];

/* -------------------------------------------------------------------------- */
/* Dates                                                                       */
/* -------------------------------------------------------------------------- */

/** `YYYY-MM`. Month precision is all a CV ever honestly has. */
export const isoMonth = z.string().regex(/^\d{4}-(?:0[1-9]|1[0-2])$/, "expected a YYYY-MM month");

/** `YYYY-MM-DD`. Used where a real day is known, such as when evidence was captured. */
export const isoDate = z
  .string()
  .regex(/^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/, "expected a YYYY-MM-DD date");

/**
 * A span of time. `end: null` means "still going" — stated explicitly rather
 * than inferred from a missing field, so the difference between "ongoing" and
 * "we forgot to fill this in" is visible in the data.
 */
export const period = z
  .strictObject({
    start: isoMonth,
    end: isoMonth.nullable(),
  })
  .refine((value) => value.end === null || value.end >= value.start, {
    message: "period ends before it starts",
    path: ["end"],
  });

export type Period = z.infer<typeof period>;

/* -------------------------------------------------------------------------- */
/* Identifiers                                                                 */
/* -------------------------------------------------------------------------- */

/** URL-safe identifier, also used as the public route segment. */
export const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "expected a lowercase kebab-case slug");

/**
 * Branded ids. The brand is what stops an EvidenceId from being passed where a
 * SkillId is expected — the two are both strings, and the compiler is the only
 * thing standing between us and a reference that silently points nowhere.
 */
const brandedId = <B extends string>(prefix: string) =>
  z
    .string()
    .regex(
      new RegExp(`^${prefix}_[a-z0-9]+(?:-[a-z0-9]+)*$`),
      `expected an id like ${prefix}_some-slug`
    )
    .brand<B>();

export const evidenceId = brandedId<"EvidenceId">("ev");
export const claimId = brandedId<"ClaimId">("cl");
export const skillId = brandedId<"SkillId">("sk");

export type EvidenceId = z.infer<typeof evidenceId>;
export type ClaimId = z.infer<typeof claimId>;
export type SkillId = z.infer<typeof skillId>;
