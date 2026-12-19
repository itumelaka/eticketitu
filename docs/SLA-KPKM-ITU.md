# SLA KPKM / ITU — keputusan pemilik 19 Disember 2026

**Status: release v6.7.0; GAS v12 diterbitkan dan frontend disediakan untuk main.** Pemilik menerima baseline KPKM serta matriks sasaran dalaman ITU. Sumber [Piagam Pelanggan Bahagian Perkhidmatan Digital KPKM](https://www.kpkm.gov.my/bm/korporat/bahagian-dan-unit/bahagian-perkhidmatan-digital): maklum balas dua jam selepas aduan, tindakan tanpa alat ganti tujuh hari bekerja, penyelesaian dengan alat ganti 30 hari bekerja. Piagam adalah komitmen unit berkenaan; ITU menerima baseline ini sebagai dasar operasi dalaman. Tiada dakwaan ia matriks wajib semua agensi kerajaan.

| Tahap | Respons dalaman | Penyelesaian dalaman |
| --- | --- | --- |
| P1 Kritikal | 30 min | 4 jam operasi |
| P2 Tinggi | 1 jam | 9 jam operasi |
| P3 Normal | 2 jam | 27 jam operasi |
| P4 Rendah | 2 jam | 45 jam operasi |

Kekalkan dua KPI berasingan: baseline KPKM 120 min respons, 7/30 hari bekerja penyelesaian berdasarkan klasifikasi alat ganti yang disahkan; sasaran P1–P4 ialah sasaran operasi dalaman. Cadangan tafsiran operasi 1 hari = 540 minit, Isnin–Jumaat 08:00–17:00 MYT tanpa potongan rehat (pengurusan boleh menentukan semula). Jangan jeda KPI kasar KPKM kerana vendor; pause yang diluluskan hanya untuk KPI aktif dalaman. Cuti Melaka menggunakan jadual [BKPP JPM](https://www.kabinet.gov.my/hari-kelepasan-am/) dan pengumuman sah; audit perubahan, tiket ditutup tidak diubah tanpa pembetulan terkawal. Jumaat 16:30 + 120 min = Isnin 09:30, Selasa jika Isnin cuti.

## Audit sebelum migrasi — v6.6.1 (main 26de6304)
- Frontend sudah mempunyai respons pertama melalui Ambil tindakan, bukti JPG/PNG 1 MiB selepas mampatan, role canClose, muat turun bukti, tetapan cuti add/remove, API holiday, e-mel/Telegram dan penugasan.
- README melaporkan Apps Script v11 dan gambar dalam tab persendirian BUKTI_PEMBAIKAN. Backend tidak disimpan dalam repo; enforcement, privasi, trigger dan deploy tidak dapat disahkan dari repo.
- KPI frontend dahulu mengabaikan tiket belum dijawab walaupun lewat. Versi RC membetulkan denominator berdasarkan deadline server dan memasukkan tiket terbuka yang lewat, memisahkan unknown/pending/excluded. KPI bukti gambar berdasarkan rekod hasRepairProof; tidak mengesahkan kandungan gambar.
- Laporan SLA resolusi hanya dipaparkan apabila backend membekalkan kpkmResolutionDueAt dan resolvedAt dalam epoch milliseconds. Jika tiada: N/A. Tidak mereka atau kira deadline sebenar dari tarikh paparan. Nilai resolusi server mesti berdasarkan kategori alat ganti, priority, kalendar dan versi dasar.
- Module sla-policy.js mengandungi pengiraan tulen, boleh dipindahkan ke Apps Script selepas semakan keserasian. Ia bukan integrasi API atau konfigurasi GAS aktif.
- PWA version.json, cache shell dan asset query diselaraskan ke 6.7.0 untuk RC. Main kekal 6.6.1 sehingga UAT.

## Spesifikasi sasaran (termasuk baki pembangunan)
1. Audit source GAS v11, simpan backup, sahkan field dan role sebenar; tambah medan secara additive pada staging: priority, partsClass (WITHOUT_PARTS/WITH_PARTS/UNCLASSIFIED), createdAt, firstResponseAt, resolvedAt, policyVersion, calendarVersion, responseDueAt, kpkmResolutionDueAt, priorityResolutionDueAt, cycle, state history, audit event. Jangan expose ID Sheet/properties/secrets di GitHub.
2. Admin triage kategori/impact, tetapkan priority dan partsClass dengan alasan. Server menentukan deadline dari createdAt dan kalendar. Rekod perubahan prioriti/tarikh, jangan padam breach yang sudah berlaku. Belum diklasifikasikan: N/A, senarai untuk tindakan admin.
3. Escalation 50/80% dan selepas deadline, satu event tiap ticket/cycle/metric/stage dengan dedup/retry; trigger GAS (staging, setiap 5 min cadangan). Email/Telegram minimum data. P1 dan insiden siber: saluran rasmi ICTSO/CSIRT segera walaupun luar pejabat, rujuk [DKICT DVS DM-0901](https://www.dvs.gov.my/dvs/resources/auto%20download%20images/56026ad424e48.pdf#page=63) dan [NACSA Pekeliling Am Bil. 4/2022](https://www.nacsa.gov.my/government.php).
4. Backend wajib validasi sesi/role/assigned, status expected, catatan, gambar sah MIME/magic bytes/saiz, hasil ujian fungsi; gunakan lock, idempotency dan audit. Kekalkan had 1 MiB yang sedia ada selagi belum diluluskan migrasi bukti. Tiada pautan gambar awam. Simpan bukti setiap cycle; pengesahan file privacy dan retention mengikut DVS.
5. Tarikh cuti admin: preview, audit sumber dan sebab, lock, recalculation tiket terbuka; jangan ubah status sejarah senyap. Reopen cycle baharu, pause hanya untuk sasaran aktif dalaman; baseline KPKM terus diukur. Integrasikan API dan paparan prioriti hanya selepas kontrak disahkan.
6. KPI bulan: deadline cohort MYT, timestamp <= due lulus; deadline terlepas walaupun belum dijawab gagal. Tiada denominator N/A, unknown berasingan; snapshot version pada backend untuk laporan sejarah. KPI cadangan respons >=95%, resolution >=90%, bukti 100% (pengecualian dilapor asing).

## Rekod implementasi 19 Disember 2026

- GAS v12 diterbitkan pada deployment asal; versi 11 kekal pilihan rollback. Trigger `installSlaTrigger` execution completed pada 22:05 MYT. Penghantaran sebenar eskalasi belum diuji.
- Admin triage priority/partsClass dengan alasan dan revision; data tambahan dalam SLA_TIKET. Deadline dikira di server dan resolution deadline dibekukan semasa penutupan. Tiket sejarah tanpa klasifikasi mempunyai N/A, bukan pematuhan palsu.
- Backend menolak tutup tanpa klasifikasi atau bukti JPG/PNG sah; had 1 MiB dan semakan juruteknik yang ditugaskan dikekalkan.
- Escalation 50%, 80%, breach, log SLA_ALERTS, dedup per tiket/metrik/tahap/saluran, retry, maks 8 penghantaran setiap run. Telegram dan e-mel juruteknik; ICTSO/CSIRT rasmi masih manual.
- Kalendar cuti add/remove admin sedia ada; pengiraan tiket terbuka menggunakan kalendar semasa. Pause/reopen, konfigurasi separuh hari, audit sumber cuti terperinci dan snapshot KPI respons sejarah belum lengkap. Bukan tuntutan pematuhan penuh DKICT.
- Sumber backend sanitised dalam `backend/Code.gs` dan patch; placeholder ID mesti dipulihkan hanya di Apps Script berakses terkawal. Jangan commit ID Sheet, client secret, token atau data pengguna. Salinan ini untuk audit/test, bukan auto-deploy.
- Jalankan `node --test tests/sla-policy.test.js tests/backend-sla.test.js`. Ujian automatik 8+5 lulus pada staging; UAT live tidak melibatkan tiket sebenar/aduan palsu atau penghantaran notifikasi tanpa semakan.
- Rollback jika berlaku regression: revert commit release (jangan force-push); pilih GAS v11 untuk deployment asal; hentikan trigger slaEscalationTick melalui Apps Script jika rollback; jangan padam data SLA_TIKET/SLA_ALERTS.

## Checklist pelepasan
- [x] Persetujuan pemilik baseline KPKM.
- [x] Audit frontend GitHub dan pembetulan KPI; modul matematik dan ujian unit.
- [x] Semak/backup source GAS v11, schema, role, bukti, konfigurasi cuti dan integrasi trigger.
- [x] Integrasi triage, priority/parts, official dan internal resolution, audit perubahan, paparan dashboard, trigger escalation.
- [ ] Pause/reopen, snapshot respons sejarah dan saluran ICTSO/CSIRT rasmi.
- [ ] UAT lengkap: Jumaat/cuti khas, exact deadline, role bypass, upload gagal, concurrency, reassign, escalation dedup/retry, migrasi, rollback, regression login/tiket/Telegram, PWA mobile.
- [x] Kelulusan pemilik untuk release live; GAS v12 deployed dan trigger installed.
- [ ] Pengesahan penerimaan hujung-ke-hujung live serta penghantaran notifikasi eskalasi.

Ujian unit: `node --test tests/sla-policy.test.js`. UAT live penuh belum dijalankan; jangan andaikan keseluruhan sasaran telah disahkan.