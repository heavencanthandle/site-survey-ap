# Setup

## 1. Build and install on the Pixel 9a

The app uses native modules, so it runs as its own app (not Expo Go).

Easiest (cloud build, no Android Studio):
1. `npm install`
2. `npx eas-cli login` (free Expo account)
3. `npx eas-cli build -p android --profile preview`
4. Open the link it prints on the phone and install the APK.

For live development: `--profile development`, install that APK, then `npm start`.

## 2. Google Drive sign-in (one time, about 10 minutes)

1. Go to https://console.cloud.google.com, create a project (e.g. "Site Survey").
2. APIs & Services → Library → enable **Google Drive API**.
3. OAuth consent screen → External → add your Gmail as a **test user**. Scope: `.../auth/drive.file`.
4. Credentials → Create OAuth client ID → **Android**.
   - Package name: `com.heavencanthandle.sitesurvey`
   - SHA-1: run `npx eas-cli credentials` → Android → copy the SHA-1 of the keystore.
5. Put the client id in `app.json` → `expo.extra.googleAndroidClientId`, rebuild.

The app uses the `drive.file` scope: it can only see the SiteSurvey files it created.

## 3. PC tool (Windows)

1. Install **Google Drive for Desktop** and sign in with the same Gmail. Note the drive letter
   (usually `G:\My Drive`). Right-click the `SiteSurvey` folder → *Available offline* (faster).
2. Install Python 3.11+ from python.org.
3. In `pc-tool/`:
   ```
   pip install -r requirements.txt
   copy config.example.json config.json   (edit paths if needed)
   python sitesurvey.py all
   ```
   First run downloads the Whisper model (~1.5 GB). An NVIDIA GPU makes it much faster; CPU works.
4. Optional: Task Scheduler → run `python sitesurvey.py all` every 30 minutes.

Transcripts are written into the job's `transcripts/` folder on Drive. Next time you tap Sync on
the phone, they appear under the Talk tab, where you confirm them and can delete the audio.

## 4. Claude

Point Claude (desktop or Claude Code) at `C:\SiteSurvey\` and the Drive `SiteSurvey` folder.
Each job folder's `SUMMARY.md` is the quickest read; `survey.db` is best for questions across jobs.
