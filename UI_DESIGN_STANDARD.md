# eICT ITU UI / UX Design Standard

## 1. Design Objective

eICT ITU must look like an **official institutional ICT system**, not a generic startup dashboard or gaming interface.

The design must clearly represent:

**Institut Teknologi Unggas**  
**Jabatan Perkhidmatan Veterinar**

Visual keywords:

```text
Formal
Government
Institutional
Professional
Modern
Reliable
Clean
Accessible
Alive
```

---

## 2. Corporate Visual Direction

Use a DVS-inspired corporate colour system.

Recommended starting design tokens:

```css
:root {
  --dvs-navy: #083B66;
  --dvs-blue: #0B67A3;
  --dvs-sky: #1A9AD7;
  --dvs-red: #C62828;

  --surface: #FFFFFF;
  --surface-soft: #F3F6F8;
  --text-main: #17212B;
  --text-muted: #617180;
  --border: #D7E0E7;

  --success: #207A43;
  --warning: #B7791F;
  --danger: #B42318;
}
```

These are application design tokens inspired by the DVS visual direction; final production values may be tuned against an approved official logo / corporate identity asset.

### Usage

**Navy / blue**
- application header;
- navigation;
- primary buttons;
- formal titles;
- key dashboard cards.

**Red**
- DVS accent;
- warning / destructive emphasis;
- use sparingly.

**White / soft grey**
- application surfaces;
- forms;
- cards;
- tables.

Avoid an overly dark UI as the default.

---

## 3. Header

Desktop suggested layout:

```text
[Logo] eICT ITU
       ICT Helpdesk & Asset Support System
       Institut Teknologi Unggas
-------------------------------------------------
Navigation                         Date | Live Clock
```

Mobile:

```text
[Logo] eICT ITU          [Menu]
Institut Teknologi Unggas
Live date · Live clock
```

The department identity should remain visible without overwhelming the screen.

---

## 4. Live Clock

A live clock is a **required feature**.

Display:

```text
Rabu, 9 September 2026
05:53:42 PM
```

Recommended behaviour:

- update every second;
- use device local time;
- Malaysian locale;
- accessible `aria-live="off"` to avoid screen-reader noise every second;
- clock must not trigger full application re-render.

Suggested implementation concept:

```js
setInterval(updateClock, 1000);
```

Use:

```text
ms-MY
Asia/Kuala_Lumpur
```

where appropriate.

---

## 5. Buttons — Raised and Alive

Buttons must feel tactile and interactive.

Primary button characteristics:

- visible depth;
- subtle shadow;
- slight gradient or controlled tonal difference;
- hover elevation;
- pressed movement;
- clear focus ring.

Recommended CSS behaviour:

```css
.button-primary {
  border: 0;
  border-radius: 12px;
  box-shadow:
    0 5px 0 rgba(4, 48, 83, .95),
    0 10px 18px rgba(10, 68, 112, .18);
  transform: translateY(0);
  transition:
    transform .14s ease,
    box-shadow .14s ease,
    filter .14s ease;
}

.button-primary:hover {
  transform: translateY(-2px);
  filter: brightness(1.04);
}

.button-primary:active {
  transform: translateY(3px);
  box-shadow:
    0 2px 0 rgba(4, 48, 83, .95),
    0 5px 10px rgba(10, 68, 112, .14);
}
```

### Important

"Alive" does **not** mean excessive animation.

Avoid:

- constant bouncing;
- flashing;
- neon glow;
- distracting looping animation.

Use micro-interactions only.

---

## 6. Cards

Dashboard cards should have:

- white / very light surface;
- modest border;
- subtle shadow;
- 12–16px corner radius;
- clear status icon;
- bold metric;
- colour strip or icon accent.

Status colour must never be the only status indicator.

Always include text.

---

## 7. Ticket Status Presentation

Suggested badge treatment:

```text
BARU             Blue
DALAM TINDAKAN   Navy / cyan
MENUNGGU         Amber
SELESAI          Green
DITUTUP          Grey
DIBATALKAN       Red
```

Badges should have:

- icon where useful;
- text;
- sufficient contrast.

---

## 8. Typography

Recommended:

```text
Inter
Arial
system-ui
sans-serif
```

The UI should remain readable on older office PCs.

Suggested hierarchy:

```text
Page title      28–34px
Section title   20–24px
Card title      15–18px
Body            14–16px
Table           13–15px
```

Avoid ultra-thin fonts.

---

## 9. Forms

Forms should be suitable for both PC and phone.

Minimum:

- label above field;
- required marker;
- 44px+ touch target;
- obvious focus state;
- clear validation message;
- no placeholder-only labels.

Primary call to action:

```text
HANTAR TIKET
```

Secondary:

```text
BATAL
SEMAK TIKET
```

---

## 10. Dashboard Motion

Allowed:

- number count-in once;
- button hover / press;
- card hover elevation on desktop;
- loading skeleton;
- small status transition;
- toast slide/fade.

Avoid animation that delays operational work.

Respect:

```css
@media (prefers-reduced-motion: reduce)
```

---

## 11. Footer

Required footer identity:

```text
Hak Cipta Terpelihara © [TAHUN] ICT, Institut Teknologi Unggas,
Jabatan Perkhidmatan Veterinar.
```

Recommended additional line:

```text
eICT ITU — ICT Helpdesk & Asset Support System
```

Year should be dynamic:

```js
new Date().getFullYear()
```

---

## 12. Accessibility

Minimum requirements:

- keyboard accessible;
- visible focus;
- semantic labels;
- contrast suitable for operational use;
- mobile touch targets;
- status not represented by colour alone;
- reduced-motion support;
- no text rendered as decorative image when normal HTML text can be used.

---

## 13. PWA Icon

Use the approved eICT ITU app icon.

Generate production icon sizes later:

```text
192x192
512x512
maskable 512x512
apple-touch-icon
favicon
```

Icon must remain legible at small size.

---

## 14. Overall Visual Rule

The application should feel:

> **"Sistem ICT rasmi Institut Teknologi Unggas yang moden dan hidup."**

Not:

> "consumer app", "gaming HUD", or "generic admin template".
