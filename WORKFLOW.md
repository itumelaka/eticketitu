# eICT ITU Workflow

## Staff Ticket Submission

1. User opens eICT ITU.
2. Application loads current master data.
3. User identifies staff record.
4. User selects location.
5. User selects asset if applicable.
6. User selects category.
7. User enters issue description.
8. Priority defaults to `NORMAL` unless another rule is applied.
9. User may attach a photo.
10. User presses the raised primary `Hantar Tiket` button.
11. Backend validates input.
12. Backend generates `TICKET_ID`.
13. Ticket is created with status `BARU`.
14. History entry is written.
15. Confirmation screen displays the ticket number.

---

## Admin Workflow

```text
BARU
  -> DALAM TINDAKAN
  -> MENUNGGU
  -> DALAM TINDAKAN
  -> SELESAI
  -> DITUTUP
```

Admin actions may include:

- assign to PIC;
- record diagnostic;
- record action;
- wait for spare part;
- wait for vendor;
- wait for user;
- mark resolved;
- close ticket;
- cancel invalid / duplicate ticket.

---

## Suggested Transition Rules

```text
BARU
  -> DALAM TINDAKAN
  -> DIBATALKAN

DALAM TINDAKAN
  -> MENUNGGU
  -> SELESAI
  -> DIBATALKAN

MENUNGGU
  -> DALAM TINDAKAN
  -> SELESAI
  -> DIBATALKAN

SELESAI
  -> DITUTUP
  -> DALAM TINDAKAN

DITUTUP
  -> terminal

DIBATALKAN
  -> terminal
```

---

## Public Ticket Tracking

Minimum v1 result should show:

- Ticket ID
- Date submitted
- Location
- Issue summary
- Current status
- Last updated
- Assigned status / PIC where appropriate

Sensitive internal notes should not automatically be exposed to staff.

---

## Dashboard v1

Top cards:

```text
Tiket Baru
Dalam Tindakan
Menunggu
Selesai Hari Ini
Jumlah Tiket Aktif
```

Useful lists:

- Latest tickets
- Oldest open tickets
- Tickets assigned to current admin

---

## Future Workflow

Possible future phases:

- QR Asset Passport
- preventive maintenance
- spare-part tracking
- vendor escalation
- SLA
- feedback / rating
- email acknowledgement
- Telegram notification
