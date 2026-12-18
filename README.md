# Offline-first automation website

Static site: `index.html`, `styles.css`, `script.js`, plus `fonts/` (self-hosted, SIL OFL 1.1) and `img/`.
No build step, no framework, no external requests.

## Business details still to add

The page shows no placeholder text to visitors. These are worth adding when you have them:

| Where | What |
|---|---|
| `script.js` → `CONFIG` | Contact details (all set; edit here if they change) |
| `packages.html` → Care plan | Currently says pricing, response times and visit frequency are agreed after installation. Add real terms if you want them public |
| `contact.html` → FAQ | Warranty answer says terms come in writing with the quote; data/access answer is general |
| Every page → footer | Business registration details (an HTML comment marks the spot) |

## Pages

| File | What's on it |
|---|---|
| `index.html` | Hero and a list of links to every page |
| `demo.html` | The interactive offline demo |
| `services.html` | Problems we solve, with photos |
| `how-it-works.html` | The six-step process and the "what works offline" table |
| `packages.html` | The four packages and the care plan |
| `contact.html` | Consultation form, WhatsApp/phone/email, FAQ |

The header and footer are repeated in each file, so a change to the menu or footer must be made in all six. Each inner page ends with a link to the next one. "Request a quote" links open `contact.html?package=…` and the form preselects that package.

## Publishing changes

GitHub Pages tells browsers to keep files for 10 minutes. Each page loads `styles.css?v=…` and `script.js?v=…`; after editing either file, change that number in all six pages so visitors get the new version straight away.

## Enquiry form

The form checks the details, then offers **Send on WhatsApp** or **Send by email** with the enquiry written out. Nothing is stored or sent by the website itself; the visitor sends it from their own app.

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

The photos in `img/photos/` are free Unsplash images (Unsplash License), used to illustrate the kind of spaces InstallEase works in. **They are not InstallEase installations.** The footer credits the photographers and says the images are illustrative: @elite_prop19 (hero house), @prydumanodesign (short-let living room), @___atmos (office), @kirill2020 (network patch panel), @alextyson195 (door and keypad) and @huumsauna (wall control panels).

Replace them with photos of your own completed work once you have them. Keep the same file names and sizes (WebP, about 1400 px wide plus a half-size copy) or update the `srcset` in `index.html`, and remove the footer credit when every photo is your own.

## Fonts

Fraunces (headings), Atkinson Hyperlegible Next (body) and IBM Plex Mono (technical labels and device states) are self-hosted in `fonts/` under the SIL Open Font License; the licence texts are alongside.
