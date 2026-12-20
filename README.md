# WOODYZ Listing Lab — Product Research Studio

A single-owner, static workspace served locally or from GitHub Pages. It has no application server, login or cloud database.

- SKU-based product catalog with an active-product switcher
- product-scoped listing, economics, captures, research, daily logs and experiments
- local product-image upload and preview (never uploaded)
- competitor/review evidence capture from pasted text or the Chrome extension handoff
- recurring phrase extraction labeled as observed evidence, not search volume
- return-risk checks for dimensions, pieces, size, packaging, finish and related complaints
- verified-draft generation for title, bullets and backend terms, copied into Listing Lab for final validation
- browser-local storage with encrypted backup and preview-first restore
- manually refreshed extension captures, with the latest capture replacing the previous record for the same listing URL

## Safe data model

The app stores structured records in this browser's IndexedDB using schema v2. Each product has a UUID and linked captures, research, economics, daily logs and experiments; rules remain shared. Data is not synchronized across browsers or devices. A v1 database is transactionally upgraded to the product schema, while first-start localStorage migration still requires a verified backup and retains the original copy. Browser data is origin-specific, so moving between GitHub Pages and localhost requires importing an exported JSON file. Use **Backup & setup** to export all database stores as an AES-256-GCM encrypted JSON file. A password-derived key uses PBKDF2-SHA-256 (600,000 iterations) with a fresh random salt and IV. WOODYZ never stores the password or key; losing the password means the backup cannot be decrypted. Encrypted v1 backups remain importable and are upgraded during preview.

Restore decrypts and validates the backup before showing a preview. The merge is transactional: identical IDs are skipped, conflicting IDs keep the existing local record, new records are added, and empty starter placeholders are replaced. Confirm the preview before the write begins. If the database changes after preview, the restore is rejected and must be previewed again. Older unencrypted WOODYZ JSON exports remain available as a clearly flagged, one-time migration path. Keep each timestamped backup file in your chosen private location; the app's recent-export history stores metadata only, not copies of backup files. Transfer the backup password separately from the file.

The app does not collect marketplace passwords, bypass CAPTCHA, scrape in the background, publish listings, or claim that competitor phrase frequency equals search volume. Extension captures are user-triggered. Capturing the same listing URL again updates its saved record; seller analytics and sales performance must be entered from your reports, as the extension does not capture those.

## Run locally

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173/` from this directory. The app has no build step. Use a stable localhost origin for each device so its IndexedDB remains available.

## Chrome extension handoff

The existing extension hands off a URL-hash capture to the app. Product-page captures are shown in Listing Lab with a **Use as my product** action; competitor and search-result captures are shown in Product Research. Product captures are stored locally without replacing your active listing until you choose that action. The extension extracts available title, brand, category, size, dimensions and product details; marketplace page layouts vary, so review and verify the captured facts. Re-capturing the same product URL updates its saved record; different product URLs are separate records. This is a manual refresh, not an automatic weekly job. The app does not collect seller analytics; enter report metrics in Daily Log.
