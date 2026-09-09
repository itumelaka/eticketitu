# Codex Start Prompt — eICT ITU

Use this file as project context before implementing code.

## Project

Build **eICT ITU — ICT Helpdesk & Asset Support System** for:

**Institut Teknologi Unggas, Jabatan Perkhidmatan Veterinar.**

Workspace:

```text
C:\Users\burnk\OneDrive\Documents-assets\eTicket ITU
```

Repository:

```text
itumelaka/eticketitu
```

Architecture:

```text
GitHub Pages / PWA
        ->
Google Apps Script API
        ->
Google Sheets / Google Drive
```

## Mandatory Rules

1. Read all root Markdown documentation before implementation.
2. Treat `DATA_MODEL.md` as the initial schema reference.
3. Do not hardcode STAFF, LOKASI, KATEGORI or ASET.
4. Do not expose secrets in frontend code.
5. Keep backend validation authoritative.
6. Every significant ticket mutation must write audit history.
7. Do not use `BIL` as an identifier.
8. Avoid broad unrelated refactors.
9. Preserve stable behaviour when patching.
10. Prefer small, reviewable implementation phases.

## UI Requirements

Read `UI_DESIGN_STANDARD.md`.

Mandatory:

- formal Institut Teknologi Unggas / Jabatan Perkhidmatan Veterinar appearance;
- DVS-inspired colour palette;
- raised, tactile buttons;
- subtle hover / active interactions;
- live date and clock;
- responsive PWA;
- dynamic footer copyright:

```text
Hak Cipta Terpelihara © [YEAR] ICT, Institut Teknologi Unggas,
Jabatan Perkhidmatan Veterinar.
```

## First Development Objective

Do **not** build the entire application in one pass.

First:

1. inspect repository;
2. confirm existing files;
3. compare against documentation;
4. report proposed minimal Phase 1 file changes;
5. wait for approval before broad implementation if working interactively.

Phase 1 target:

```text
GAS read-only master-data API
```

No destructive spreadsheet migration.
