# Change Log

All notable changes to the "transify-v2" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [Unreleased]

## [1.1.3] - 2026-09-28

### Changed
- Make `npm run build` increment the patch version before packaging the VSIX
- Add `npm run package:vsix` for packaging the current version without incrementing it
- Use the Marketplace version badge in README to avoid stale hard-coded versions

## [1.1.2] - 2026-09-28

### Changed
- Disable workspace local cache by default
- Load translations during workspace startup without creating or updating local cache files
- Exclude local OMX runtime state from the VSIX package

### Fixed
- Allow Add Key form action buttons to wrap instead of overflowing narrow sidebars

## [1.1.0] - 2026-06-29
### Added
- Add workspace local cache under `.transify-v2/`, with per-resource / per-collection and per-language cache files
- Add Translation Status editor panel and command: `Transify: Open Translation Status`
- Add new setting: `transify.enableLocalCache`
- Add new setting: `transify.cacheTtlHours`
- Add new setting: `transify.translationStatusDefaultLanguageCodes`
- Add Translation Status custom sheet title override
- Add Translation Status language multi-select and workspace-default saving
- Add Translation Status translated text preview by clicking language pills
- Add Translation Status expand / collapse for translated and missing language lists

### Changed
- Improve Translation Status refresh flow to fetch the latest remote translations when requested
- Limit Translation Status language loading to selected languages and load them concurrently for better performance
- Reorganize React webview entry structure for sidebar and editor panel pages

### Fixed
- Avoid git branch lookup before the current project is initialized, preventing `fatal: not a git repository` after reload or early panel usage

## [1.0.1] - 2026-06-26
### Changed
- Bump extension package version to `1.0.1`

## [1.0.0] - 2026-06-26
### Added
- Rename the extension package to `transify-v2`
- Migrate translation loading to Transify V2 and UTM
- Support `translator.utmCollections` and `translator.utmLazyCollections`
- Continue supporting legacy `collections` and `lazyCollections` as UTM collection sources for migration compatibility
- Add fallback initialization from `transify.resourceProjectMap` when project config is unavailable
- Merge `transify.resourceProjectMap` resources into project resource options for migrated projects

### Changed
- Stop using legacy TSP translation-loading endpoints
- Fetch resource data from Transify native APIs and collection data from UTM
- Update project path display to use workspace-relative paths
- Update repository metadata to the current Transify V2 repository

## [0.2.7] - 2026-01-21
### Changed
- Remove the `resourceToAdd` selector from Add Key form; use the sidebar selection to drive target resource and only show Add Key for `resource` selections

### Fixed
- Ensure key-existence checking works correctly when the key is auto-filled
## [0.2.6] - 2026-01-19
### Added
- Add UTM collection translation fetching support via CDN, including timestamps API helper
- Support new translator config format: `translator.utmCollections` and `translator.utmLazyCollections`
- Add `resourceToAdd` selector in Add Key form, with options merged/deduped from project resources and `transify.resourceProjectMap`
- Add webview-specific Transify map types to avoid build-time type mismatch

### Changed
- Split cached translations into legacy `collection` and `utmCollection` to avoid confusion when switching collections
- Extend sidebar resource selector to include resources from `transify.resourceProjectMap` (for UTM-migrated projects)
- Update GET_TRANSIFY message protocol to support `utmCollections`

### Fixed
- Fix key-existence and batch validation using stale resource ID after switching `resourceToAdd`

## [0.2.5] - 2025-12-26
### Added
- Update Readme asset url

## [0.2.4] - 2025-12-24
### Added
- Google credentials check in Sync2GoogleSheet component
  - Check credentials status on component mount
  - Show warning alert when credentials not configured
  - Add button to configure credentials directly from UI
  - Only display branch name and sheet link when checkbox is checked and both spreadsheetId and credentials are configured

### Changed
- Improve conditional rendering logic in Sync2GoogleSheet
  - Hide branch name and Google Sheet info when checkbox is unchecked
  - Show appropriate alerts for missing configurations with action links
- Update extension initialization
- Completely rewrite README.md
  - More comprehensive and visually appealing documentation
  - Add usage guides, screenshots, and detailed feature descriptions
### Fixed
- Fix batch update submit logic in AddTransifyForm
- Fix timing issue where credentials check was triggered immediately after configuration request

## [0.2.3] - 2025-12-23
### Fixed
- Fix white screen issue when clicking Add Key or Update Key buttons

## [0.2.2] - 2025-12-17
### Added
- Resource-project mapping configuration (`transify.resourceProjectMap`)
  - Map resource IDs to project names for correct URL generation
  - Support new URL format: `/projects/{project}/resources/{resourceId}`
  - Fallback to old URL format when project not configured
- Fallback initialization using `resourceProjectMap` when translator config not found
- Auto-initialize webview panel when opened via command
- Extract sheetId from jiraId for Google Sheet navigation
  - Parse jiraId format (e.g., "SPML-1234" → 1234) for gid parameter
  - Generate Google Sheet links with proper sheet navigation

### Changed
- Update all resource URLs to support project parameter
  - HoverProvider: Use new URL format with project mapping
  - FilterList: Use new URL format with project mapping
  - GoogleSheetProvider: Use new URL format with project mapping
- Improve Google Sheet link generation
  - Rename parameters: `sheetId` → `spreadsheetId`, `gid` → `sheetTitle`
  - Extract numeric ID from jiraId for sheet navigation
  - Add `target="_blank"` to external links
- Improve git branch detection with fallback logic
  - Try `${workspacePath}/${projectPath}` first
  - Fallback to `${workspacePath}` if first attempt fails
  - Better error messages with all attempted paths
- Update form labels for better clarity
  - "Normal" → "Single Key"
  - "Plural" → "Plural Key"
  - "Batch JSON" → "Batch Keys"
- Add form border styling for better visual separation

### Fixed
- Fix webview panel not opening when called via command before manual activation
- Fix Google Sheet link generation to use correct gid parameter from jiraId

## [0.2.1] - 2025-11-26
### Fixed
- Fix Apple Silicon (M1/M2) compatibility issue with keytar
- Auto-fallback to VSCode SecretStorage when keytar is unavailable

## [0.1.10] - 2025-10-16
### Added
- Batch JSON import mode for adding multiple translation keys at once
  - Support up to 50 keys per batch
  - Real-time JSON validation with detailed error messages
  - Auto-detect existing keys for smart add/update
- Enhanced search functionality
  - Case-insensitive search matching
  - Intelligent result sorting (exact > prefix > contains)
  - Keyword highlighting with yellow background
  - Detailed match statistics display
- UI improvements
  - Change "Filter By" from Select dropdown to Radio buttons
  - Optimize project selector to display full relative path

## [0.1.9] - 2023-02-10
### Added
- Support mmf module


## [0.1.8] - 2022-09-22
### Added
- Support switch language
- Support search by transify content

## [0.1.7] - 2022-09-13
### Fixed
- Failed to show translation when there has serveral keys in one line.


## [0.1.6] - 2022-08-31
### Added
- Support old version


## [0.1.5] - 2022-08-31
### Added
- Support update keys
- Google sheet add "create/update" columns


## [0.1.4] - 2022-08-29
### Fixed
- Fix bundle

## [0.1.3] - 2022-08-29
### Added
- Update google sheet format styles

## [0.1.2] - 2022-08-26
### Added
- Automatic identification of sub-applications, support for application switching
- Use virtual list for transify key list
- Info user when successfully sync to Google Sheet

## [0.1.1] - 2022-08-22
### Added
- Update README and ChangeLog
- Support "hover" tips

## [0.1.0] - 2022-08-20
### Added

- Support auto sync transify keys to google sheets.


## [0.0.2] - 2022-08-9

### Changed

- Fix "reload" problem with not rereading configuration
- Update **README** docs
- Remove filter-prefix **sl\_**

## [0.0.1] - 2022-08-09

### Added

- Quick search
- Quick add normal keys
- Quick add plural keys
