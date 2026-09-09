# eICT ITU Security

## Security Boundary

GitHub Pages is a public static frontend.

Anything sent to the browser must be assumed viewable by the user.

Therefore:

> Security must be enforced in the Google Apps Script backend, not by hiding frontend controls.

---

## Never Commit

Do not commit:

- passwords;
- private tokens;
- Telegram bot tokens;
- Google service-account JSON;
- OAuth client secret;
- session secrets;
- unrestricted Drive credentials;
- private bulk datasets.

---

## Admin Authorisation

Admin actions must verify:

- admin identity;
- matching `ADMIN` record;
- `ACTIVE = TRUE`;
- permitted role.

Roles initially:

```text
SUPERADMIN
ADMIN
```

Frontend-only role checking is insufficient.

---

## Backend Validation

Every write API must validate:

- allowed action;
- required fields;
- valid location;
- valid asset if supplied;
- valid category;
- valid priority;
- valid ticket state transition;
- admin permission where required.

---

## Audit Trail

Write an entry to `SEJARAH_TIKET` for significant events:

```text
CREATE
ASSIGN
STATUS_CHANGE
NOTE
RESOLVE
CLOSE
CANCEL
```

---

## Attachment Security

If ticket image upload is enabled:

- enforce supported MIME types;
- enforce maximum size;
- generate safe filenames;
- do not trust the original filename;
- avoid unrestricted public write access;
- store only required file metadata / URL.

---

## PWA / Browser Storage

Do not permanently cache:

- administrator ticket data;
- authentication token without expiry;
- sensitive notes;
- mutable API JSON.

---

## Error Handling

Production responses should not expose:

- stack traces;
- spreadsheet internals;
- secrets;
- unnecessary backend implementation details.

Use stable error codes and user-friendly messages.
