# Tomioka — Portfolio

A one-page developer portfolio with an interactive WebGL sculpture, project case studies, technical skills, and light and dark themes.

## Run locally

```sh
npx wrangler dev
```

The project serves static files from `public/`:

- `public/index.html` — page content, sections, and project list
- `public/app.js` — project panel content, theme toggle, contact form
- `public/scene3d.js` — the interactive 3D sculpture (drag to rotate)
- `public/styles.css` — all styling and theme variables

## Editing

- **Name, email, links** — search `public/index.html` for `Tomioka`, `mirodil0601@gmail.com`, and the footer links.
- **Projects** — the project list is in `index.html`; the detail panels are the `projects` object at the top of `public/app.js`. Each entry needs a matching `data-project` value on its button.
- **Colors** — edit the `--bg`, `--ink`, `--accent` variables at the top of `public/styles.css`.

## Contact form

The form has no backend. On submit it opens the visitor's email app with the message pre-filled and addressed to the site owner. To collect messages in a database instead, add a Worker route that accepts a `POST` and store submissions there.
