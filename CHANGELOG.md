# Sejarah versi eICT ITU

## 6.7.0 — 19 Disember 2026

- Baseline KPKM: respons 2 jam, penyelesaian 7/30 hari bekerja mengikut alat ganti; sasaran dalaman P1–P4 berasingan.
- KPI respons mengambil kira deadline cohort, aduan terbuka lewat, pending, unknown dan excluded.
- Modul SLA bebas dependency, ujian unit, paparan resolution apabila disokong oleh backend, dan versi cache PWA diselaraskan.
- GAS v12: triage admin dengan revision dan audit, tarikh akhir disahkan server, tutup selepas klasifikasi dan bukti pembaikan, deadline resolusi dibekukan pada penutupan.
- Trigger eskalasi lima minit dipasang; rekod dedup/retry e-mel dan Telegram. Ujian integrasi mock 5/5 lulus. UAT live penuh belum disahkan; lihat [checklist](docs/SLA-KPKM-ITU.md).

## 6.6.0

- Paparkan tarikh akhir dan pencapaian respons pertama dalam portal serta laporan.
- Wajibkan juruteknik yang ditugaskan melampirkan gambar ketika menutup tiket.

## 6.5.2 — 16 Disember 2026

- Apps Script 9 menggunakan nombor ICT-TROUBLE-0001 dan seterusnya. Nombor tiket dan rujukan sejarah diselaraskan.
- Nama pelapor disertakan dalam jadual laporan admin dan cetakan A4.

## 6.5.1 — 16 Disember 2026

- Asingkan borang, dashboard dan laporan pentadbir. Kekalkan bar navigasi dan draf aduan semasa bertukar halaman.

## 6.5.0 — 16 Disember 2026

- Apps Script 8 menyemak peranan dan juruteknik aktif, merekodkan tugasan dan memulangkan keputusan e-mel serta Telegram.
- Laporan pentadbir dengan penapis tarikh Malaysia, graf, ringkasan status dan cetakan A4.
- Butang muat semula status mengekalkan input aduan. Medan aset disorok jika tiada pilihan. Butang pemasangan dibuang.
- Pengesahan input tambahan, semakan konflik dan had penugasan semula.

## 6.4.0 — 16 Disember 2026

- Pulihkan sesi tab daripada sessionStorage selepas muat semula dan sahkan melalui dashboard sebelum memaparkan data. Borang dan senarai tiket tidak disimpan.
- Papar baki 30 minit dari log masuk. Padam sesi semasa log keluar, apabila tamat tempoh atau apabila pelayan menolak sesi.

## 6.3.0 — 16 Disember 2026

- Animasi tiket 3D semasa log masuk, memuatkan dashboard, menghantar tiket dan mengemas kini status.
- Dialog tengah skrin memaparkan nombor tiket atau ralat sehingga ditutup. Mod kurang gerakan menggunakan ikon statik.
- Cache PWA dikemas kini. Tiada perubahan pada Apps Script.

## 6.2.0 — 15 Disember 2026

- Memperkenalkan ikon tiket 192 dan 512 piksel, ilustrasi laptop dan header baharu.
- Menyusun semula skrin log masuk untuk desktop dan telefon, serta menambah kesan timbul pada kad dan butang.
- Membezakan status tiket dengan teks dan warna pada dashboard.
- Mengemas kini manifest dan cache PWA. Backend kekal pada Google Apps Script versi 7.

[Rekod kemajuan dan skop semakan](docs/PROGRESS-2026-12-15.md) · [Kod v6.2.0](https://github.com/itumelaka/eticketitu/commit/161acc4f8f52b35e6c2f9050ba5369db05745439)

## 6.1.0 — 15 Disember 2026

- Membenarkan Super Admin aktif yang berdaftar masuk tanpa rekod staf. Staf dan pentadbir biasa masih memerlukan rekod staf aktif.
- Menambah padanan alamat Gmail bertitik untuk Super Admin dan semakan rekod bertindih.
- Menerbitkan Google Apps Script versi 7.

## 6.0.0 — 15 Disember 2026

- Mengekalkan antara muka di GitHub Pages selepas log masuk Google. Apps Script berfungsi sebagai API.
- Menggunakan Google OAuth dengan PKCE, state dan nonce. Kaedah kod e-mel telah dibuang.
- Menyediakan borang aduan, senarai tiket pelapor, dashboard pentadbir, sejarah tindakan dan makluman e-mel serta Telegram.

## Catatan perancangan awal

Senarai asal di bawah merekodkan cadangan awal projek. Perkara seperti jam langsung dan format nombor tiket sasaran belum disahkan sebagai fungsi versi semasa.

### Added
- eICT ITU project identity.
- ICT Helpdesk & Asset Support System branding.
- Institut Teknologi Unggas identity.
- GitHub Pages / PWA direction.
- Google Apps Script backend direction.
- Google Sheets data model.
- Asset support concept.
- Ticket audit history.
- Initial PWA logo.
- Documentation baseline.
- Formal DVS-inspired UI design standard.
- Raised and interactive button requirement.
- Live date and clock requirement.
- Dynamic institutional copyright footer.

### Decisions
- Windows Server is not required for v1.
- Active Directory is not required.
- Master data must be dynamic.
- Location list must not be hardcoded.
- Ticket ID target is `EICT-YYYY-NNNN`.
