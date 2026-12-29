# Contributing to Faultline

Start with an issue or a small pull request. Please avoid copying an entire book or exercise. Propose a learning outcome and original practice scenario instead.

## Development

1. Fork and clone.
2. Install Node 22.12 or later and run npm ci.
3. Create a focused branch.
4. Run npm test, npm run validate, npm run build.
5. Open a pull request. Include the business problem, expected behaviour, tests and screenshots for UI changes. Disclose assumptions and any model limitations.

## Add a mission

The source of truth is src/data/missions.json, src/data/scenes.json, src/data/chapters.json and src/data/book_index.json, not generated HTML.

- Append an ID without changing old IDs, so learners keep progress.
- Select a course section (act) and meaningful title.
- Start with a fictional business problem. Write clear learning points, a concrete invariant, a prediction with one correct answer, and event frames with explicit state values.
- For a coding mission, define a precise input/output contract and at least two normal and two incident tests. Provide optional sample answers in all four supported languages in `src/data/samples/`, with a plain-language explanation and a production limitation. For each supported language, update its corresponding `*-walkthroughs.json` with one entry for every nonblank source line (original line number, exact source, and a specific note explaining what it does and why it is needed). The coverage tests reject missing or stale source lines. Keep answers hidden by default. Each answer must pass normal and incident tests.
- For a design mission, describe alternatives and explain their model assumptions. Keep any answer choices hidden until learners have proposed their own design.
- Add a trade-off question and a real-system extension.
- If the mission relates to a book, add the chapter reference and reciprocal mission mapping. Write original explanations; no scans, lengthy quotations, copied diagrams or copyrighted example code.
- Add vocabulary or recall prompts where helpful.
- Preserve the existing test schema; validate and run the app.

## Design

Follow DESIGN.md. Prioritize accessible reading and keyboard controls. The fault table must visualize the actual state, not merely decorate it. All visual claims require labelled data. Test at 390 and 1440 CSS pixels and with reduced motion. No new dependency without a reason.

## Review

Do not merge unreviewed changes that alter core scoring, test execution, source mappings or the contribution policy. Report vulnerabilities privately using SECURITY.md. Keep discussion technical, welcoming and respectful.

## Copyright and licensing

You retain ownership of your original contributions. Submitting a contribution does not assign your copyright to Faultline or its maintainers. By submitting material for inclusion, you confirm that you have the right to license it under the applicable repository license, including permission from an employer or other copyright holder where required. Original contributions are offered under the repository's MIT license. Third-party materials retain their own notices and terms; identify their source and license before submitting them.

The existing MIT license permits commercial reuse and redistribution. A contribution does not grant the maintainers an exclusive license, ownership of unrelated work, or rights beyond the applicable license. A different license for material owned by others would require their permission.
