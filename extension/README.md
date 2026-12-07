# Deutschweg Übersetzer: Chrome extension

The site's translator in a browser popup, on every page. It is the same code as the side panel
(`js/translator/`), with the built-in dictionary and the Alltag place words packed in, so it works
offline for those words and looks up everything else online (MyMemory, German Wiktionary).

Three ways to open it:
- **Toolbar icon** (pin it via the puzzle-piece menu), or **Ctrl+Shift+Y** (Mac: ⌘+Shift+Y).
- **Right-click selected text → „Übersetzen: …“**: opens the translator with that word.
- **Address bar:** type `dw`, a space, then a word, and press Enter.

The last search is kept while the browser is open. Change the shortcut at `chrome://extensions/shortcuts`.

## Build
```bash
python scripts/build_extension.py
```
This writes `_extension/` (the unpacked extension) and `_extension.zip` (for the Chrome Web Store).
Both are gitignored. CI builds it on every push and PR too: open the run under *Actions* and download
the **deutschweg-chrome-extension** artifact (a zip of the same folder).

The popup's own files live here (`manifest.json`, `popup.*`, `background.js`, `icons/`). The build copies
in every site module `popup.js` imports (followed recursively), `css/translator.css` and the dictionary
data at their site paths, so a translator change on the site reaches the extension at the next build.
Icons come from `python scripts/make_icons.py`.

## Install it for yourself (no store needed)
1. Build (or download the CI artifact and unzip it).
2. Open `chrome://extensions`, switch on **Developer mode** (top right).
3. **Load unpacked** → pick the `_extension` folder. Pin the icon from the puzzle-piece menu.

After a rebuild, press ↻ on the extension's card. Edge works the same way at `edge://extensions`.

## Publish to the Chrome Web Store
1. **Developer account:** sign in at https://chrome.google.com/webstore/devconsole with your Google
   account and pay the one-time registration fee (US$5 at the time of writing). Verify your contact email.
2. **Bump the version** in `extension/manifest.json` for every upload after the first (the store rejects
   a version it has seen), then run `python scripts/build_extension.py`.
3. **New item** → upload `_extension.zip`.
4. **Store listing:** description (use the text at the top of this file), category *Education*, language
   German/English, the 128px icon (`extension/icons/icon-128.png`) and at least one screenshot
   (1280×800 or 640×400: open the popup on a page and capture it).
5. **Privacy tab:**
   - Single purpose: “Translate words between English and German and show their grammar.”
   - Permission justifications: `contextMenus`: “adds ‘Übersetzen’ to the right-click menu for selected
     text”; `storage`: “passes the selected word to the popup and remembers the last search for the
     browser session”.
   - Remote code: **No** (all scripts are in the package).
   - Data use: the extension collects no personal data. Words that are not in the built-in dictionary
     are sent to api.mymemory.translated.net and de.wiktionary.org to translate them. Tick the
     certifications. If the form asks for a privacy policy URL, link to the *Privacy* section below
     (on GitHub).
6. **Distribution:** choose **Unlisted** (only people with the link can install it) or **Public**, then
   **Submit for review**. Review usually takes a few days; you get an email when it is live.
7. **Updates:** bump the version, rebuild, then *Package → Upload new package* on the item, and submit again.

Microsoft Edge Add-ons (https://partner.microsoft.com/dashboard/microsoftedge) accepts the same zip and
has no registration fee.

## Privacy
Deutschweg Übersetzer stores no personal data and has no account or analytics. The last search is kept
in the browser's session storage and is cleared when the browser closes. A word that is not in the
built-in dictionary is sent, on its own, to the MyMemory translation API (api.mymemory.translated.net)
and to German Wiktionary (de.wiktionary.org) to look it up; nothing else about you or the page is sent.
