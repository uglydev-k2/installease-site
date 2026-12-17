# Offline-first automation website

Static site: `index.html`, `styles.css`, `script.js`, plus `fonts/` (self-hosted, SIL OFL 1.1) and `img/`.
No build step, no framework, no external requests.

## Replace these placeholders before launch

| Where | What |
|---|---|
| `script.js` → `CONFIG` | All contact details are set; edit here if they change |
| `index.html` | Dashed "[… to be confirmed]" tags: care plan terms, warranty, data/access policy, business registration |
| `index.html` → Packages | Feature lists; remove `<span class="confirm">To confirm</span>` once a feature is confirmed |

Until the WhatsApp number is set, the WhatsApp button shows a setup note instead of opening a broken link.

## View locally

Double-click `index.html`, or run a local server from this folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000

## Live site

https://uglydev-k2.github.io/installease-site/

## Deploy to GitHub Pages

1. Create a repository and push the contents of this folder to its root (`index.html` at the top level).
2. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, choose `main` and `/ (root)`, then Save.
3. The site appears at `https://<username>.github.io/<repository>/` after a minute or two. All paths are relative, so it works in a sub-folder.
4. Update the canonical and `og:url` tags to the final address.

## Logo

The Hub House logo is in `img/favicon.svg` (mark) and inline in the header and footer. The full brand kit (SVG + PNG files) lives in the separate `installease-brand/logo/` folder.

## Photography

The photos in `img/photos/` are free Unsplash images (Unsplash License), used to illustrate the kind of spaces InstallEase works in. **They are not InstallEase installations.** The page labels them "Illustrative image" and credits the photographers in the footer: @elite_prop19 (hero house), @prydumanodesign (short-let living room), @___atmos (office), @kirill2020 (network patch panel), @alextyson195 (door and keypad) and @huumsauna (wall control panels).

Replace them with photos of your own completed work once you have them. Keep the same file names and sizes (WebP, about 1400 px wide plus a half-size copy) or update the `srcset` in `index.html`, and remove the "Illustrative image" captions and footer credit when every photo is your own.

## Fonts

Fraunces (headings), Atkinson Hyperlegible Next (body) and IBM Plex Mono (technical labels and device states) are self-hosted in `fonts/` under the SIL Open Font License; the licence texts are alongside.
