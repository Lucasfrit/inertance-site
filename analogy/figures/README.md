# Native component reference figures

Static SVG exports of Inertance's component renderer, with original teaching
labels. `provenance.json` records native source hashes, fixture/sample details and
existing AGPL-3.0-or-later software-art scope. No additional CC grant is made.
No paper/course images were copied.

From the site checkout, after rebuilding the app:

    node tools/export-analogy-figures.cjs
    node tools/check-analogy.cjs

The exporter uses Playwright/Chrome only during development. The reference page
loads plain SVG images; it does not run the solver. Re-export after intentional
renderer changes; the browser check verifies the provenance source hashes.
