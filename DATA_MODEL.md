# eICT ITU Data Model

The spreadsheet schema is the initial operational source of truth for eICT ITU v1.

Do not rename columns casually after implementation begins.

---

## STAFF

Current fields:

```text
BIL
NAMA
JAWATAN
NO. TELEFON
EMAIL
```

Recommended addition before production:

```text
STAFF_ID
```

Example:

```text
STF-001
STF-002
```

`NAMA` must not be used as the permanent primary identifier.

---

## LOKASI

```text
BIL
LOKASI
```

Location data is dynamic and may grow over time.

Frontend must not hardcode the list.

---

## ASET

```text
BIL
ASSET_ID
NAMA_ASET
JENIS
JENAMA
MODEL
SERIAL_NO
NO_ASET
LOKASI
CATATAN
```

`ASSET_ID` is the system reference.

`NO_ASET` can store the formal organisational asset number where available.

---

## TIKET

Current schema:

```text
BIL
TICKET_ID
CREATED_AT
STAFF_ID
NAMA
TELEFON
EMAIL
LOKASI
ASSET_ID
KETERANGAN
PRIORITI
STATUS
GAMBAR_URL
ASSIGNED_TO
UPDATED_AT
CLOSED_AT
```

Recommended addition:

```text
CATEGORY_ID
```

Recommended placement:

```text
... LOKASI | ASSET_ID | CATEGORY_ID | KETERANGAN ...
```

This creates a clean reference to `KATEGORI`.

---

## ADMIN

```text
BIL
ADMIN_ID
NAMA
EMAIL
ROLE
ACTIVE
```

Initial roles:

```text
SUPERADMIN
ADMIN
```

Initial administrator mapping must be maintained in the private operational data source and verified by backend code.

---

## KATEGORI

```text
BIL
CATEGORY_ID
NAMA_KATEGORI
ACTIVE
```

Suggested initial values:

```text
CAT-001 | Hardware
CAT-002 | Software
CAT-003 | Network / Internet
CAT-004 | Printer / Scanner
CAT-005 | Projector / Display
CAT-006 | CCTV
CAT-007 | Account / Access
CAT-008 | Peripheral
CAT-009 | Lain-lain
```

---

## SEJARAH_TIKET

```text
BIL
HISTORY_ID
TICKET_ID
TIMESTAMP
ACTION
OLD_STATUS
NEW_STATUS
USER
CATATAN
```

Operational rule:

> Ticket history should be append-only during normal system use.

---

## Valid Ticket Status

```text
BARU
DALAM TINDAKAN
MENUNGGU
SELESAI
DITUTUP
DIBATALKAN
```

---

## Valid Priority

```text
RENDAH
NORMAL
TINGGI
KRITIKAL
```

---

## Timestamp

Backend should use an unambiguous timestamp.

Example:

```text
2026-09-09T17:53:00+08:00
```

Frontend may display a localised Malaysian date/time.

---

## BIL Column

`BIL` is display-only.

It is not:

- primary key;
- relationship key;
- API identifier.

Any existing `#NUM!` display formula issue should be fixed independently and must not affect system identifiers.
