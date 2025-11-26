# Change Log

All notable changes to the "transify" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [Unreleased]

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
