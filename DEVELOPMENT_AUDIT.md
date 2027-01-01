# Productive development audit

**Repository reviewed:** `ITwoman2026/productive`  
**Branch:** `main`  
**Review scope:** Static source review of the HTML, JavaScript, CSS, PWA manifest and service worker.  
**Device targets:** Android and iPhone.

## Summary

The repository contains a substantial single-page planner with daily planning, calendar, goals, study, Deen, wellness, weekly planning, budgeting, journal, lifestyle and settings sections. Most user data is designed to remain in browser local storage.

This was a static code review. It did not include execution in real Android/iOS browsers, automated browser tests, or a production deployment verification.

## Changes made during this audit

1. Linked `manifest.json` from `index.html`.
2. Added iOS web-app metadata to the document head.
3. Registered `sw.js` on page load.
4. Updated the service worker to cache the core app files, privacy and disclaimer pages; claim clients on activation; remove older Productive caches; and provide a cached navigation fallback.

## Findings requiring attention

### High priority — HTML buttons call missing JavaScript functions

The following inline handlers were found in `index.html`, but matching function declarations were not found in `script.js`:

- `addTimetable`, `addMeal`, `setWaterGoal`, `addGratitude`, `shareWin`
- `addBigGoal`, `addYearlyGoal`, `addTahajjud`, `addFast`, `addHadith`
- `countDhikr`, `undoDhikr`
- `addCheckin`, `savePeriod`, `saveWeeklyReflection`
- `saveBudget`, `addTransaction`, `addSavingsGoal`, `addBill`
- `addJournalGratitude`, `saveMonthlyReflection`
- `addRoutine`, `addShoppingItem`, `addBucketItem`, `addVisionItem`
- `updatePlannerName`, `setWallpaper`, `resetBackdrop`

Some existing functions may provide equivalent functionality under different names, but the current HTML handlers do not call those names. These controls need to be wired to working functions and tested.

### High priority — element ID mismatches

The custom-link code reads `#customLinkTitle` / `#linkTitle`, while the HTML supplies `#customAppName`. The custom-section code reads `#customSectionTitle` / `#sectionTitle`, while the HTML supplies `#customSectionName`. Planner-name code reads `#plannerName` / `#nameInput`, while the HTML supplies `#bannerNameInput`.

These mismatches can prevent values from being saved or restored.

### PWA and offline support

The manifest and service worker were present but were not linked/registered by the main page. The registration and cache update are now in place. The live deployment still needs verification on HTTPS and on actual devices. Offline use of third-party Hadith and prayer-time services remains dependent on network availability unless their data is separately cached.

### Data and privacy

Planner data is stored in browser local storage. This is device/browser-profile storage, not account-based cloud sync. Users can lose data if they clear browser storage, change browsers/devices, or uninstall/reset their browser profile. Backup export and restore should be tested with real files, including invalid and oversized files.

Location coordinates are sent to the AlAdhan API when prayer times are requested. Hadith text is loaded from external CDN-hosted data. These dependencies and the privacy wording should be checked whenever providers or app behaviour change.

### Religious content

The Hadith reader has remote Arabic and English loading with local fallback content. The fallback English content includes summaries, so it should not be presented as a complete verbatim translation. Verify the source, numbering, translation rights and references before public release.

### Mobile and accessibility

The CSS includes responsive layouts and reduced-motion handling. Static inspection cannot confirm touch usability, safe-area spacing, keyboard behaviour, screen-reader announcements, colour contrast or layout at every viewport size. Test on real iPhone Safari and Android Chrome.

## Device test plan

- Install from the live HTTPS site using Add to Home Screen.
- Check all navigation tabs and every visible button.
- Add, edit, complete and delete sample records in every section.
- Reload and reopen the app; verify local data persistence.
- Export a backup, clear test data, restore the backup, and verify records.
- Test invalid backup files and storage-quota failures.
- Test location denied, location unavailable and successful prayer-time retrieval.
- Test Hadith loading with network available and unavailable.
- Test offline launch after the first successful visit.
- Check portrait/landscape, small phone screens, large text and keyboard overlays.

## Release recommendation

Do not describe the app as fully tested or production-ready until the missing handlers and ID mismatches are corrected and the device test plan has passed. Keep a backup of the repository before further functional changes.
