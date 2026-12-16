# Changelog

## [0.11.1] - 2026-12-16

### Changes
- fix: let Zernio v3 reuse Late credentials while preserving saved node types (#41)


## [0.11.0] - 2026-12-07

### Changes
- feat: node version 2 on the Zernio API v2 (#39)
- ci: publish via npm Trusted Publishing (OIDC) instead of NPM_TOKEN (#38)


## [0.10.0] - 2026-12-03

### Changes
- feat: rename the Late node to Zernio and pass n8n verification checks (#37)


## [0.9.0] - 2026-11-30

### Changes
- feat(conversions): Send Conversion action in the Zernio node (ZERNIO-2686) (#36)


## [0.8.1] - 2026-11-30

### Changes
- chore: describe Zernio as the unified social API and deprecate n8n-nodes-late (#35)


## [0.8.0] - 2026-06-29

### Changes
- feat(posts): accept a dynamic media array via "Media Items (JSON)" (#32)


## [0.7.2] - 2026-06-29

### Changes
- fix(posts): publish thread items + show Post ID for the Unpublish operation (#31)


## [0.7.1] - 2026-05-14

### Changes
- Merge pull request #27 from zernio-dev/ci/npm-provenance


## [0.7.0] - 2026-05-12

### Changes
- feat(tiktok): expose PHOTO carousel, auto_add_music, AIGC and commercial content settings (#26)


## [0.6.0] - 2026-05-12

### Changes
- feat(tiktok): expose PHOTO carousel media type with auto_add_music for background music
- feat(tiktok): expose commercial content disclosure (brand organic / branded content)
- feat(tiktok): expose AI-generated content (AIGC) flag for videos
- feat(tiktok): expose video cover timestamp (ms) field

## [0.5.4] - 2026-04-08

### Changes
- chore: add module comment to posts resource
- Merge pull request #25 from zernio-dev/fix/auto-release-publish-trigger
- fix: use PAT for release creation so publish.yml triggers


## [0.5.3] - 2026-04-07

### Changes
- Merge pull request #24 from zernio-dev/fix/double-v1-resource-urls


## [0.5.2] - 2026-03-24

### Changes
- fix: use NodeApiError and NodeOperationError instead of generic Error


## [0.5.1] - 2026-03-24

### Changes
- Merge pull request #21 from zernio-dev/fix/media-upload-filename-extension
- fix: ensure uploaded filenames have proper extensions from MIME type


## [0.5.0] - 2026-03-24

### Changes
- Merge pull request #15 from zernio-dev/feat/auto-sync-api-changes
- feat: auto-sync with Zernio API changes


## [0.4.4] - 2026-03-19

### Changes
- fix: remove form-data dependency for n8n Cloud compatibility


## [0.4.3] - 2026-03-19

### Changes



## [0.4.0] - 2026-03-19

### Changes
- fix: rebrand display names to Zernio, keep internal names for workflow compat
- fix: allow n8n-nodes-late publish to fail without blocking n8n-nodes-zernio
- feat: add dual publish as n8n-nodes-zernio alongside n8n-nodes-late
- docs: update README logo and branding to Zernio


## [0.3.3] - 2026-03-17

### Changes
- fix: update all getlate.dev URLs to zernio.com


## [0.3.2] - 2026-03-04

### Changes
- Merge pull request #19 from zernio-dev/fix/media-upload-binary-filesystem-v2
- fix: support binary data uploads in filesystem-v2 mode


## [0.3.1] - 2026-02-12

### Changes
- Merge pull request #16 from zernio-dev/fix/error-handling-account-validation
- fix: improve error handling and account validation for post operations
- docs: update README with all supported resources and operations


## [0.3.0] - 2026-01-26

### Changes
- feat: add facebook page list and GBP location switch endpoints


## [0.2.0] - 2026-01-26

### Changes
- feat: add 6 new platforms and 14 new resources (v0.1.0)


## [0.0.12] - 2025-11-01

### Changes
- Fix errors given n8n feeback (#13)


## [0.0.11] - 2025-10-15

### Changes
- Fix official publication errors (#12)


## [0.0.10] - 2025-09-21

### Changes
- Fix variable interpretation bug & enhance project structure (#11)
- Develop (#10)


## [0.0.9] - 2025-09-18

### Changes
- Fix minor bugs (#9)


## [0.0.8] - 2025-09-18

### Changes
- Develop (#8)
- Update workflow triggers (#7)


## [0.0.7] - 2025-09-18

### Changes
- Update auto-release.yml


## [0.0.6] - 2025-09-18

### Changes
- Update workflows (#5)
- Update accounts issue (#4)


