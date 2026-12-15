🇬🇧 English · [🇮🇹 Italiano](README.it.md)

# GECO — showcase website (`docs/` folder)

Static two-language (Italian/English) website for the GECO project. No build step,
no external dependencies (no CDN, no remote fonts, no cookies): it is plain HTML and CSS.

```
index.html          Italian page (site root)
en/index.html       English page
assets/style.css    styles (light and dark mode)
assets/site.js      remembers the language choice; first visit from a non-Italian browser → /en/
assets/favicon.svg
.nojekyll           tells GitHub Pages to serve the files as they are
```

## Publish on GitHub Pages (free)

1. The repository must be **public** (free GitHub Pages requires it).
2. In the repository: **Settings → Pages**. Under *Build and deployment* choose
   **Source: Deploy from a branch**, **Branch: `main`**, folder **`/docs`** (not root: the root is the app), then **Save**.
3. After a minute the site is live at `https://<your-user>.github.io/geco-frontend/`
   (the address is shown at the top of the Pages settings).
4. Optional — custom domain: in the same page enter the domain under *Custom domain*,
   create the DNS record GitHub indicates (a `CNAME` pointing to `<your-user>.github.io`) and tick
   *Enforce HTTPS*.

> The documentation links point to the `geco-backend` and `geco-frontend` repositories on
> GitHub: they work only if those repositories are **public**.

## Edit the site

Texts are in the two HTML files (`index.html` and `en/index.html`): keep them aligned.
Colors are the variables at the top of `assets/style.css`. To add screenshots, put the
images in `assets/` and add an `<img src="assets/name.png" alt="...">` where you want them
(in `en/index.html` use `../assets/name.png`).

## License

MIT — see [LICENSE](../LICENSE).
