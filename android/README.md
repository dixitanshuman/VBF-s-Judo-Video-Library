# VBF Judo for Android

Shows the website full screen (a Trusted Web Activity, drawn by Chrome) and adds the turntable home screen widget. Website changes appear in the app without a new version.

- Build: `gradle :app:assembleRelease` with the Android SDK (platform 36) and JDK 17 or later. Test: `gradle :app:testDebugUnitTest`; pictures of the widget land in `app/build/widget`.
- Signing: put `signing.properties` (`storeFile`, `alias`, `password`) beside `settings.gradle`. This repository is public, so never commit it or the key. Without the same key, phones refuse the update.
- Raise `versionCode` in `app/build.gradle` for every release.
- The website must serve `/.well-known/assetlinks.json` with the package name and the key's SHA-256 fingerprint. Otherwise the app shows an address bar.
- The widget reads `GET /api/widget` with the key that the settings page hands over through `vbfjudo://widget?key=…`.
