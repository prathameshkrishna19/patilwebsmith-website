# PatilWebsmith (plain HTML + CSS + JavaScript)

No Node.js, npm or build step needed.

**Run:** double-click `index.html` (internet is needed for the hero video, Google Fonts and the 3D library).
For a local server: VS Code > "Live Server", or `python -m http.server` and open http://localhost:8000.

**Deploy:** upload everything in this folder to your hosting / GitHub Pages (`CNAME` is included).

## Pages
`index.html`, `about.html`, `process.html`, `contact.html`,
`services/` (ecommerce, corporate, maintenance, landing, custom),
`portfolio/` (ecommerce, manufacturing, interior, education, restaurant, healthcare), `404.html`.

## Files
- `css/style.css`: theme (HSL variables), `.liquid-glass`, animations, all layouts
- `js/main.js`: menu, dropdowns, scroll reveal, tilt cards, process ring, contact form
- `js/scenes.js`: the 12 three.js 3D scenes (`data-scene="orb|cubes|towers|gear|target|network|cross|plate|books|frames|globe|cage"`)
- Hero video URL: the `<video>` tag at the top of `index.html`

Edit text directly in the HTML files. 3D uses three.js r128 from cdnjs; if it is blocked the pages still work without the 3D canvases.
