import { z } from "zod";

/**
 * Where something happened, at city granularity.
 *
 * There is deliberately no street address field. A public, indexed CV needs the
 * city so a recruiter can judge timezone and commute; a home address on it is
 * only a liability. See the risk register, R17.
 */
export const locationSchema = z.strictObject({
  city: z.string().trim().min(1),
  /** ISO 3166-1 alpha-2, uppercase. */
  country: z.string().regex(/^[A-Z]{2}$/, "expected an ISO 3166-1 alpha-2 country code"),
  remote: z.boolean(),
});

export type Location = z.infer<typeof locationSchema>;
