# WOODYZ Listing Capture extension

1. Start the local WOODYZ app with `python -m http.server 4173` from the `woodyzapp` folder, then open `http://localhost:4173/`.
2. Open Chrome and go to `chrome://extensions`.
3. Enable **Developer mode**.
4. Choose **Load unpacked**.
5. Select this `extension` folder — select the folder containing `manifest.json`, not the ZIP file or its parent.
6. Open an Amazon or Flipkart product page, click the extension, and choose **Collect product** or **Save as competitor reference**.
7. Leave the WOODYZ app URL set to `http://localhost:4173/` unless you run the local server on a different port.

After changing extension files, return to `chrome://extensions` and click **Reload** on WOODYZ.

Open an Amazon.in or Flipkart page, open the extension, select that marketplace tab, and choose a capture action. The popup displays and saves the captured fields locally in the extension. Select **Open captured data in WOODYZ** only after reviewing the preview; product captures appear in Listing Lab, where **Use as my product** copies available facts into your listing. Review and verify them because marketplace page layouts vary. Competitor captures remain in Product Research. If capture fails, the popup shows the reason.

The extension requests access only to Amazon.in, Flipkart, and loopback addresses. The WOODYZ URL must be `localhost` or `127.0.0.1`; before handoff, the popup checks that the local server responds with the WOODYZ app. Keep the extension's saved capture until WOODYZ shows its save confirmation, since the extension cannot independently acknowledge the IndexedDB write.
