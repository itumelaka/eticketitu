# eICT ITU Architecture

## Purpose

eICT ITU uses a lightweight serverless architecture that does not depend on Active Directory or a Windows domain.

This suits an environment where client PCs may use different networks including GOVNET.

---

## Components

### Frontend

- GitHub Pages
- HTML
- CSS
- JavaScript
- Progressive Web App
- Service Worker
- Web App Manifest

### Backend

- Google Apps Script Web App
- JSON API
- Server-side validation
- ID generation
- Admin authorisation
- Audit-history writer
- Google Drive attachment handling

### Data Layer

Google Sheets tabs:

```text
STAFF
LOKASI
ASET
TIKET
ADMIN
KATEGORI
SEJARAH_TIKET
```

### Attachment Layer

Google Drive stores ticket images or supporting evidence when the upload function is enabled.

---

## Public Request Flow

```text
User
  -> GitHub Pages PWA
  -> GAS Web App
  -> Validate
  -> Google Sheets / Drive
  -> JSON response
  -> PWA
```

---

## Ticket Submission Flow

```text
submitTicket
   |
   +--> validate request
   +--> validate staff
   +--> validate location
   +--> validate category
   +--> validate asset if supplied
   +--> generate TICKET_ID
   +--> upload image if supplied
   +--> append TIKET
   +--> append SEJARAH_TIKET
   +--> return ticket confirmation
```

---

## Admin Mutation Flow

```text
Admin UI
  -> authenticate / authorise
  -> GAS API
  -> verify ADMIN record
  -> validate transition
  -> update TIKET
  -> append SEJARAH_TIKET
  -> return result
```

---

## Dynamic Master Data

The following data must be read from backend sources:

- Staff
- Locations
- Categories
- Assets
- Admin role / status

This is especially important for `LOKASI` because locations may be added over time.

---

## Suggested API Contract

Read actions:

```text
health
getBootstrap
getLocations
getCategories
getAssets
findStaff
getTicket
listTickets
```

Write actions:

```text
submitTicket
assignTicket
updateTicketStatus
addTicketNote
closeTicket
cancelTicket
```

Exact function names may be refined during implementation.

---

## Identifier Strategy

Recommended:

```text
TICKET_ID   EICT-2026-0001
ASSET_ID    AST-0001
STAFF_ID    STF-001
ADMIN_ID    ADM-001
CATEGORY_ID CAT-001
HISTORY_ID  HIS-20260909-000001
```

Sequential ticket generation should use backend locking such as Apps Script `LockService`.

---

## PWA Caching

Cache:

- HTML app shell
- CSS
- JS bundle
- icons
- static images

Avoid persistent cache for:

- mutable ticket data
- admin ticket details
- session / auth response
- sensitive API output

Prefer network-first or no-store for operational data.

---

## Future Migration

The frontend architecture should allow a future backend migration to:

- PostgreSQL
- SQL Server
- Windows Server / IIS
- Cloudflare Worker
- another REST API

without requiring a complete frontend rewrite, provided the API contract remains stable.
