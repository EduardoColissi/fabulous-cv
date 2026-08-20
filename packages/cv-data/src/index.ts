/**
 * `@cv/data` — the single source of truth for the CV.
 *
 * The schema lives here alongside the content it validates, because the two
 * always change in the same commit. Everything else in the monorepo — the site,
 * the JSON Resume export, the JSON-LD graph, llms.txt, the MCP tools, the PDF —
 * is a projection of this package.
 *
 * Nothing here may import React, Next or `node:*`: the package has to run
 * unchanged in the browser, in a Route Handler and in Vitest.
 */
export * from "./schema";
