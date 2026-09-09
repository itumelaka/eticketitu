# eICT ITU Project Status

**Last updated:** 9 September 2026

## Identity

```text
eICT ITU
ICT Helpdesk & Asset Support System
Institut Teknologi Unggas
Jabatan Perkhidmatan Veterinar
```

Tagline:

```text
Lapor · Jejak · Selesai
```

---

## Repository

```text
Owner: itumelaka
Repo:  eticketitu
```

Local workspace:

```text
C:\Users\burnk\OneDrive\Documents-assets\eTicket ITU
```

---

## Platform Decision

```text
Frontend : GitHub Pages / PWA
Backend  : Google Apps Script
Database : Google Sheets
Files    : Google Drive
```

Windows Server:

```text
NOT REQUIRED FOR V1
```

Active Directory:

```text
NOT USED
```

---

## Spreadsheet Prepared

```text
STAFF
LOKASI
ASET
TIKET
ADMIN
KATEGORI
SEJARAH_TIKET
```

---

## Admin Model

Two system administrators are planned:

```text
1 x SUPERADMIN
1 x ADMIN
```

Admin identity mapping is maintained in the operational data layer.

---

## UI Decisions

Locked requirements:

- formal institutional design;
- Institut Teknologi Unggas identity;
- Jabatan Perkhidmatan Veterinar identity;
- DVS-inspired corporate colour theme;
- raised / tactile buttons;
- subtle interactive micro-animation;
- live clock;
- live date;
- responsive PC / mobile UI;
- dynamic copyright footer.

Required copyright:

```text
Hak Cipta Terpelihara © [TAHUN] ICT, Institut Teknologi Unggas,
Jabatan Perkhidmatan Veterinar.
```

---

## Status

```text
BARU
DALAM TINDAKAN
MENUNGGU
SELESAI
DITUTUP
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

---

## Ticket Identifier

Preferred format:

```text
EICT-YYYY-NNNN
```

Example:

```text
EICT-2026-0001
```

---

## Open Items

- [ ] Add / confirm staff identifiers
- [ ] Add category reference to ticket schema
- [ ] Populate category master
- [ ] Populate admin data
- [ ] Lock admin authentication method
- [ ] Define attachment limit
- [ ] Define staff ticket lookup verification
- [ ] Build first read-only GAS API

---

## Current Phase

```text
FOUNDATION / PRE-IMPLEMENTATION
```
