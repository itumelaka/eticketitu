# eICT ITU Development Plan

## Phase 0 — Foundation

- [x] Repository created
- [x] Product identity agreed
- [x] Logo concept created
- [x] Staff master prepared
- [x] Location master prepared
- [x] Spreadsheet tabs prepared
- [x] GAS project created
- [x] UI visual direction defined
- [x] Live clock requirement defined
- [x] Institutional copyright requirement defined
- [ ] Add / confirm `STAFF_ID`
- [ ] Add `CATEGORY_ID` to `TIKET`
- [ ] Populate categories
- [ ] Populate two admin records
- [ ] Lock ticket priority rules
- [ ] Lock ticket status rules

---

## Phase 1 — GAS Read API

Implement:

```text
health
getBootstrap
getLocations
getCategories
getAssets
findStaff
```

Acceptance:

- dynamic master data loads;
- no hardcoded locations;
- consistent JSON envelope;
- no write actions yet.

---

## Phase 2 — Ticket Submission Backend

Implement:

```text
submitTicket
```

Requirements:

- validation;
- ticket ID;
- duplicate protection;
- optional photo;
- audit history.

Acceptance:

- one valid submission creates exactly one intended ticket;
- invalid submission creates none;
- confirmation returns `TICKET_ID`.

---

## Phase 3 — Public PWA

Build:

- institutional header;
- live clock;
- home screen;
- submit-ticket form;
- ticket confirmation;
- ticket tracking;
- formal DVS-inspired theme;
- raised interactive buttons;
- responsive layout;
- PWA manifest;
- service worker;
- dynamic copyright footer.

---

## Phase 4 — Admin

Build:

- admin authentication / authorisation;
- dashboard;
- ticket filter/search;
- ticket detail;
- assign;
- update status;
- notes;
- close / cancel;
- history timeline.

---

## Phase 5 — Asset Module

Build:

- asset list;
- search;
- detail;
- related ticket history.

Future:

- QR Asset Passport.

---

## Phase 6 — Reporting

Metrics:

- active tickets;
- by status;
- by category;
- by location;
- by asset;
- average resolution duration;
- ageing;
- recurring-problem assets.

---

## Phase 7 — Notification

Optional:

- email acknowledgement;
- admin email alert;
- Telegram;
- ageing / SLA alert.

---

## Version Plan

```text
v0.1.0  foundation
v0.2.0  read API
v0.3.0  ticket backend
v0.4.0  public PWA
v0.5.0  admin dashboard
v0.7.0  asset support
v0.9.0  pilot
v1.0.0  production
```
