# WOODYZ Listing Capture extension

1. Open the WOODYZ app at `https://nikshaysejwal.github.io/Woodyz-Ecommerce-solution/`.
2. Open Chrome and go to `chrome://extensions`.
3. Enable **Developer mode**.
4. Choose **Load unpacked**.
5. Select this `extension` folder — select the folder containing `manifest.json`, not the ZIP file or its parent.
6. Open an Amazon or Flipkart product page, click the extension, and choose **Collect product** or **Save as competitor reference**.
7. The extension defaults to the GitHub Pages URL. To use a local copy instead, enter `http://localhost:4173/` after starting `python -m http.server 4173` from the `woodyzapp` folder.

After changing extension files, return to `chrome://extensions` and click **Reload** on WOODYZ.

Open an Amazon.in or Flipkart page, open the extension, select that marketplace tab, and choose a capture action. The popup displays and saves the captured fields locally in the extension. Select **Open captured data in WOODYZ** only after reviewing the preview; product captures appear in Listing Lab, where **Use as my product** copies available facts into your listing. Review and verify them because marketplace page layouts vary. Competitor captures remain in Product Research. If capture fails, the popup shows the reason.

The extension requests access only to Amazon.in, Flipkart, the WOODYZ GitHub Pages path, and loopback addresses. Before handoff, the popup checks that the selected URL responds with the WOODYZ app. GitHub Pages serves the app code publicly; product data is stored in this browser's IndexedDB, separately from any localhost copy or other device. Keep the extension's saved capture until WOODYZ shows its save confirmation, since the extension cannot independently acknowledge the IndexedDB write.
