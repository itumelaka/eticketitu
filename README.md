# eICT ITU — Meja Bantuan ICT

<img src="assets/ticket-192.png" alt="Ikon tiket eICT ITU" width="88">

**Institut Teknologi Unggas · Jabatan Perkhidmatan Veterinar**

[**Buka portal eICT ITU**](https://itumelaka.github.io/eticketitu/) · [Rekod kemajuan](docs/PROGRESS-2026-12-15.md) · [Sejarah versi](CHANGELOG.md)

**Keluaran 19 Disember 2026** — PWA **v6.7.0** dan Google Apps Script **versi 12** (deployment asal dikekalkan).

## SLA KPKM / ITU

Pemilik telah menerima baseline KPKM: respons 2 jam serta jangka masa 7/30 hari bekerja mengikut keperluan alat ganti. Rujuk [spesifikasi SLA dan checklist release](docs/SLA-KPKM-ITU.md). v6.7.0 mengintegrasikan klasifikasi admin P1–P4, keperluan alat ganti, SLA resolusi, KPI dan eskalasi lima minit. Ujian automatik lulus; penerimaan hujung-ke-hujung live masih diperlukan.

## Cara lapor dan jejak isu ICT

1. Pilih **Log masuk dengan Google** dan gunakan akaun yang berdaftar dengan ITU.
2. Di **Lapor isu ICT**, pilih lokasi, kategori dan aset jika berkaitan. Terangkan masalah serta bila ia berlaku.
3. Tekan **Hantar tiket** dan simpan nombor rujukan yang dipaparkan.
4. Buka **Tiket saya** untuk menyemak status dan penyelesaian. Pelapor menerima e-mel pengesahan dan makluman apabila status berubah.

Jika sambungan terputus semasa menghantar, semak **Tiket saya** dahulu untuk mengelakkan aduan berganda.

Sesi kekal apabila anda memuat semula tab yang sama. Pemasa di bahagian atas menunjukkan baki daripada 30 minit sejak log masuk. Muat semula tidak menambah masa. Maklumat borang yang belum dihantar akan hilang jika halaman dimuat semula. Pada komputer kongsi, tekan **Log keluar** selepas digunakan.

## Tindakan pentadbir

Dalam **Dashboard Admin ICT**, cari tiket atau tapis mengikut status. Semak sejarah tindakan sebelum mengemas kini tiket.

| Status semasa | Tindakan | Hasil |
| --- | --- | --- |
| Baharu | Pilih **Ambil tindakan** | Tiket bertukar kepada **Dalam tindakan**. |
| Dalam tindakan | Isi catatan penyelesaian dan pilih **Selesaikan tiket** | Tiket bertukar kepada **Selesai**. |
| Selesai | Semak rekod tindakan | Penyelesaian tersedia untuk rujukan. |

Catatan tindakan dan penyelesaian dihantar kepada pelapor. Elakkan memasukkan kata laluan, token atau nota dalaman. Kumpulan Telegram ICT turut menerima makluman tiket.

## Tugasan dan laporan

Pilih juruteknik pada tiket terbuka, tekan **Assign tugas** dan sahkan penerima. Penugasan mengekalkan status semasa. Semak keputusan e-mel dan Telegram dalam dialog. Tekan **Ambil tindakan** apabila kerja bermula.

Buka **Laporan** untuk menapis tarikh aduan dan menyemak pecahan tiket. Pilih **Cetak / Simpan PDF** dan pilih destinasi PDF pada saiz A4 menegak. Laporan ialah paparan pentadbir sahaja.

## Akses

- Google OAuth ialah satu-satunya kaedah log masuk. Pelayan menyemak kelayakan dan peranan pengguna.
- Staf dan pentadbir biasa memerlukan rekod staf aktif. Hanya Super Admin aktif yang berdaftar boleh masuk tanpa rekod staf.
- Log masuk dan urusan tiket memerlukan internet. Gunakan **Muat semula status** di sebelah tajuk senarai untuk menyemak perkembangan tanpa memuat semula halaman.

## Hak cipta

Hak Cipta Terpelihara © ICT, Institut Teknologi Unggas, Jabatan Perkhidmatan Veterinar.

## Sasaran respons pertama dan bukti pembaikan

- Sasaran operasi ialah 2 jam kerja. Tetapan awal Isnin–Jumaat, 08:00–17:00 MYT. Admin boleh tambah atau buang tarikh di **Dashboard Admin ICT → Tetapan cuti SLA**. Perubahan mengira semula SLA bagi tiket sedia ada.
- Masa respons pertama direkod melalui catatan **Ambil tindakan**, dan catatan itu dipaparkan kepada pelapor. Resit automatik dan tugasan juruteknik tidak dikira. Laporan mengira peratus dalam sasaran daripada tiket yang telah mendapat respons dan mempunyai tarikh sah.
- Admin perlu memilih juruteknik sebelum penutupan. Juruteknik yang ditugaskan perlu menghantar catatan bersama gambar JPEG atau PNG, maksimum 1 MiB selepas pemampatan. Bukti disimpan dalam tab persendirian `BUKTI_PEMBAIKAN` dan boleh dimuat turun oleh admin melalui kad tiket.
