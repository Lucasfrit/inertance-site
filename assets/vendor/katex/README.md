# KaTeX 0.19.1

Pinned upstream npm distribution. `katex.js` is used only by `build_analogy.cjs`;
the visitor page receives pre-rendered HTML/MathML and local CSS/fonts.
No math JavaScript runs in the browser and no CDN is contacted.

- JavaScript/CSS: MIT, see LICENSE.
- Unmodified font binaries: SIL OFL 1.1, see OFL.txt and FONT-NOTICES.txt.
- provenance.json records upstream package integrity and SHA-256 per file.

Build the reference with `node build_analogy.cjs` from the site root.
