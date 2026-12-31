# Hustle Log

A small offline app with three screens: Daily log, Outreach and Decisions.
No account and no server: your data stays in your browser.
The Daily screen also sums up this week (Monday to today): calls, answer rate
(answered ÷ made) and yeses.

Prospects with a phone number or email get a Call or Email button, which opens
your device's phone or mail app.

## Run it on a computer

Unzip the folder and double-click `index.html`.

## Use it on your phone

A phone needs the files at an `https://` address so it can work offline and be
added to the home screen. One free way is GitHub Pages:

1. Sign in at github.com and create a new **public** repository, e.g. `hustle-log`.
2. Choose "uploading an existing file", drag in all the files from this folder, and commit.
3. Go to **Settings → Pages**. Under "Branch", pick `main` and `/ (root)`, then Save.
4. After a minute or two, open the address GitHub shows, on your phone.
5. iPhone (Safari): Share → **Add to Home Screen**.
   Android (Chrome): menu → **Add to Home screen** or **Install app**.
6. Open it once from the home screen while online. After that it works offline.

Public means anyone can see the app's code, not your data. Never upload a backup
or CSV file there: those contain your data.

## Keep your data safe

- Tap **Backup → Export all data (JSON)** regularly and save the file somewhere safe.
  A reminder appears if it's been 7 days. The app can't tell whether the file was
  really saved, so check that it's there. CSV export doesn't count as a backup.
- Clearing browser data, or losing the phone, erases the app's data. iPhones may also
  clear data for websites you haven't used in a while, so add it to the home screen.
- Data is separate for each place you open the app: the home screen app, the browser,
  the double-clicked file and each device. Pick one. To move, export there and
  import here.
- **Import replaces** everything in the app with what's in the backup.
- Data is not encrypted. Anyone who can unlock your device can read it, so don't
  type passwords or card numbers into notes.

## Files

| File | What it does |
|---|---|
| `index.html`, `styles.css` | Page layout and dark theme |
| `storage.js` | Saving, loading, import and export |
| `app.js`, `start.js` | Tabs, shared helpers, backup panel, startup |
| `daily.js`, `outreach.js`, `decisions.js` | The three features |
| `sw.js`, `manifest.json`, `icon*` | Offline use and home screen icon |
