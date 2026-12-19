# WOODYZ Listing Lab — Product Research Studio

A single-user, static workspace for GitHub Pages or another free static host. The Product Research Studio adds:

- local product-image upload and preview (never uploaded)
- competitor/review evidence capture from pasted text or the Chrome extension handoff
- recurring phrase extraction labeled as observed evidence, not search volume
- return-risk checks for dimensions, pieces, size, packaging, finish and related complaints
- verified-draft generation for title, bullets and backend terms, copied into Listing Lab for final validation
- browser-local storage with JSON export/import
- manually refreshed extension captures, with the latest capture replacing the previous record for the same listing URL

## Safe data model

The app stores records in this browser's localStorage; it does not sync across browsers or devices. New workspaces start empty. Existing saved user data is preserved while known starter/demo records are removed during migration. Export a JSON backup before changing browsers or devices.

The app does not collect marketplace passwords, bypass CAPTCHA, scrape in the background, publish listings, or claim that competitor phrase frequency equals search volume. Extension captures are user-triggered. Capturing the same listing URL again updates its saved record; seller analytics and sales performance must be entered from your reports, as the extension does not capture those.

## Run locally

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173/` from this directory. The app has no build step and can be deployed as static files to GitHub Pages.

## Chrome extension handoff

The existing extension hands off a URL-hash capture to the app. Product-page captures are shown in Listing Lab; competitor and search-result captures are shown in Product Research. The complete capture data is stored locally and can be expanded in the app. Re-capturing the same product URL updates its saved record; different product URLs are separate records. This is a manual refresh, not an automatic weekly job. The app does not collect seller analytics; enter report metrics in Daily Log.
