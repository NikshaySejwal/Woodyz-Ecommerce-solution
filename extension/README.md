# WOODYZ Listing Capture extension

1. Open the live WOODYZ app at `https://nikshaysejwal.github.io/Woodyz-Ecommerce-solution/` (or start it locally with `python3 -m http.server 4173` from the `woodyzapp` folder).
2. Open Chrome and go to `chrome://extensions`.
3. Enable **Developer mode**.
4. Choose **Load unpacked**.
5. Select this `extension` folder — select the folder containing `manifest.json`, not the ZIP file or its parent.
6. Open an Amazon or Flipkart product page, click the extension, and choose **Collect product** or **Save as competitor reference**.
7. If the app is hosted elsewhere, change the WOODYZ app URL in the popup before capturing.

After changing extension files, return to `chrome://extensions` and click **Reload** on WOODYZ.

Open an Amazon.in or Flipkart page, open the extension, select that marketplace tab, and choose a capture action. The popup displays and saves the captured fields locally in the extension. Select **Open captured data in WOODYZ** only after reviewing the preview; the app then imports the capture into this browser's local workspace. If capture fails, the popup shows the reason.
