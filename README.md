# eICT ITU — ICT Helpdesk & Asset Support System

![eICT ITU](assets/eict-itu-logo.png)

**eICT ITU** ialah sistem helpdesk, pelaporan kerosakan dan sokongan aset ICT untuk **Institut Teknologi Unggas, Jabatan Perkhidmatan Veterinar**.

> **Lapor · Jejak · Selesai**

---

## Project Identity

- **System:** eICT ITU
- **Full name:** ICT Helpdesk & Asset Support System
- **Organisation:** Institut Teknologi Unggas
- **Department:** Jabatan Perkhidmatan Veterinar
- **Frontend:** GitHub Pages / Progressive Web App
- **Backend:** Google Apps Script Web App API
- **Database:** Google Sheets
- **Attachments:** Google Drive
- **Local workspace:** `C:\Users\burnk\OneDrive\Documents-assets\eTicket ITU`
- **GitHub repository:** `itumelaka/eticketitu`

---

## Current Phase

`FOUNDATION / PRE-IMPLEMENTATION`

The initial spreadsheet structure, staff master, location master, backend project and product branding have been prepared.

---

## Core Modules

### Staff
- Submit ICT fault / support ticket
- Select location
- Select asset when relevant
- Select issue category
- Describe the issue
- Upload supporting image
- Receive ticket ID
- Track ticket status

### Admin
- View dashboard
- Review new tickets
- Assign ticket
- Update status
- Add action notes
- Close / cancel ticket
- Review ticket history
- Review asset-related ticket history

### Asset Support
- Asset registry
- Asset ID
- Asset location
- Brand / model
- Serial number
- Official asset number
- Ticket history

---

## High-Level Architecture

```text
Staff / Admin
      |
      v
GitHub Pages PWA
      |
      v
Google Apps Script API
      |
      +------> Google Sheets
      |
      +------> Google Drive
```

Windows Server and Active Directory are **not required** for eICT ITU v1.

---

## Ticket Lifecycle

```text
BARU
  |
  v
DALAM TINDAKAN
  |
  +----> MENUNGGU
  |         |
  |         v
  |    DALAM TINDAKAN
  |
  v
SELESAI
  |
  v
DITUTUP
```

Alternative terminal state:

```text
DIBATALKAN
```

---

## Priority

```text
RENDAH
NORMAL
TINGGI
KRITIKAL
```

Recommended default: `NORMAL`.

---

## UI Direction

The web application must look **formal, institutional and professional**.

It must visibly represent:

**Institut Teknologi Unggas**  
**Jabatan Perkhidmatan Veterinar**

Key visual requirements:

- corporate DVS-inspired colour palette;
- formal government / institutional presentation;
- clean cards and structured information hierarchy;
- raised, tactile-looking buttons;
- subtle hover / press / active animation;
- responsive mobile-first interface;
- live date and clock in the main application chrome;
- no excessive neon, gaming or informal visual treatment.

See [UI Design Standard](UI_DESIGN_STANDARD.md).

---

## Copyright

Application footer must contain:

```text
Hak Cipta Terpelihara © ICT, Institut Teknologi Unggas,
Jabatan Perkhidmatan Veterinar.
```

The year should be generated dynamically from the browser date.

---

## Documentation

- [Architecture](ARCHITECTURE.md)
- [Data Model](DATA_MODEL.md)
- [Workflow](WORKFLOW.md)
- [Security](SECURITY.md)
- [UI Design Standard](UI_DESIGN_STANDARD.md)
- [Development Plan](DEVELOPMENT_PLAN.md)
- [Project Status](PROJECT_STATUS.md)
- [Changelog](CHANGELOG.md)

---

## Development Principles

1. Do not hardcode staff, locations, categories or assets in the public frontend.
2. All business-critical validation must run in the backend.
3. Never expose passwords, secrets or privileged credentials in GitHub Pages.
4. Every important ticket mutation must generate an audit-history entry.
5. `BIL` is display-only and must never be treated as a primary identifier.
6. PWA must remain responsive and usable on GOVNET-connected PCs and mobile devices.
7. Stable functions must not be modified without a defined reason and regression testing.

---

## Branding

**eICT ITU**  
*ICT Helpdesk & Asset Support System*  
**Institut Teknologi Unggas**  
**Jabatan Perkhidmatan Veterinar**

> **Lapor · Jejak · Selesai**
