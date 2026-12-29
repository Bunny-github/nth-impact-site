# Nth Impact Solutions website

Plain HTML, CSS and JavaScript. No build step. GitHub Pages publishes the root of `main`.

- `index.html`: all page text, one commented block per section
- `styles.css`: design; colors are the variables in `:root`
- `script.js`: clock, mobile menu, service panels, Live IT problem picker, email window (every `mailto:` link opens it)
- `scenes.js`: the two 3D scenes (data hall, open rack), built with three.js in `three.js`
- `favicon.svg`, `favicon.ico`: the NTH letters from the company logo, thickened for small sizes (browser tabs); `apple-touch-icon.png`: full logo (phone home screens)
- `hall-still.jpg`: picture shown when a browser cannot display 3D
- `logo.svg` / `logo.png`: company logo for light backgrounds; `logo-light.svg` for dark; `logo-mark-light.svg` without the small text (menu bar). Never redraw or recolor these.
- `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`: browser and phone icons
- `social-preview.png`: 1200x630 image shown when the link is shared

When editing:
- Use relative paths (`styles.css`, not `/styles.css`) so the github.io address works too.
- If a `CNAME` file exists, never delete it. It holds the custom domain.
- Keep it restrained: midnight blue, fine lines, medium and light type weights. Coral is only for incidents and the contact glow.
- `scenes.js` is a module, so preview through a web server (`python3 -m http.server`), not by double-clicking the file.
- Check desktop and phone widths (390px).
- This repository is public: never add passwords, keys or private client details.
- Never invent clients, statistics or testimonials. Ask for the real ones.
- Google, AWS, Meta, Microsoft and NVIDIA are companies where candidates were placed through vendors. Never describe them as direct clients.
- "Hire talent" form: fields are in `index.html`, delivery is in `script.js` (FormSubmit to hr@nthimpactsolutions.com; needs a normal form post with the robot check, or requesters get no copy). Never send a real test request without asking the owner.
- After changing `styles.css` or `script.js`, raise the `?v=` number on both links in `index.html` so visitors don't get a saved old copy.
- The form's visa choices say what the client can support or is legally required to ask. Do not add "H-1B only" or "citizens only" style options (8 U.S.C. 1324b).
