# Mengapa memakai n8n, dan apa bedanya dengan tanpa n8n

## 1. Jawaban singkat
Web 88Sphone sengaja dibuat bisa berjalan **tanpa n8n** (mode lokal) supaya mudah didemokan dan diuji.
Namun skripsi ini mensyaratkan n8n sebagai komponen sistem, sehingga arsitektur utamanya adalah
**web (HTML/CSS/JS) -> Webhook n8n -> Google Sheets**. Rumus SAW dan hasil rekomendasinya identik di kedua
mode (sudah diuji: Top-3 dan nilai Vi sama sampai 4 desimal). Yang berubah adalah *di mana* data disimpan
dan *di mana* perhitungan dijalankan.

## 2. Alasan menggunakan n8n (bisa dipakai di Bab 1 / 2)
1. **Backend tanpa membangun server dari nol.** n8n menyediakan Webhook (menerima JSON dari web),
   node Google Sheets, Code Node JavaScript, dan Respond to Webhook. Satu workflow menggantikan
   server REST API yang biasanya ditulis dengan Node/PHP/Laravel.
2. **Arsitektur decoupled.** Antarmuka hanya mengirim `{action, min_budget, max_budget, profil}` lewat HTTP POST.
   Logika bisnis (filter stok Ready, bobot dinamis, normalisasi, Vi) berada di server, bukan di browser.
3. **Kredensial tidak berada di sisi klien.** Browser tidak pernah memegang akses ke Google Sheets;
   hanya memanggil URL Webhook. Tanpa n8n, daftar akun dan katalog harus ada di browser.
4. **Data dikelola owner tanpa menyentuh kode.** Harga, stok (Ready/Terjual), dan skor C2-C5 diubah di Google Sheets
   dan langsung dipakai pada perhitungan berikutnya.
5. **Data lintas perangkat.** Akun dan chat tersimpan di Sheets, sehingga pembeli di HP dan owner di laptop
   dapat saling berkirim pesan. Tanpa n8n, data hanya ada di browser masing-masing.
6. **Deterministik dan tanpa biaya API LLM.** Code Node menjalankan SAW; tidak ada halusinasi spesifikasi.
7. **Dapat diukur.** Waktu respons (klik -> respons JSON tampil) pada Bab 2.3.4 hanya bermakna jika ada
   permintaan jaringan ke Webhook; web menyediakan pencatatan dan unduh CSV untuk ini.
8. **Selaras dengan penelitian terdahulu** yang menjadi dasar keterbaruan (Hariyadi & Soraya; Ramadanti & Rahim; Riza dkk.).

## 3. Perbedaan dengan dan tanpa n8n
| Aspek | Tanpa n8n (mode lokal) | Dengan n8n + Google Sheets |
|---|---|---|
| Tempat perhitungan SAW | Browser pembeli | Code Node n8n |
| Katalog dan stok | Tertanam di app.js | Dibaca dari sheet Catalog |
| Akun | localStorage satu perangkat | Sheet Users, berlaku di semua perangkat |
| Chat pembeli-owner | Hanya antar tab di perangkat yang sama | Sheet Chats, lintas perangkat (polling 5 detik) |
| Keamanan | Data akun ada di browser | Browser hanya memegang URL Webhook |
| Edit data oleh owner | Ubah kode | Ubah sel Google Sheets |
| Waktu respons | Sekitar 0,1-3 ms | Ratusan ms, tergantung jaringan |
| Kebutuhan | Hanya index.html | n8n aktif + Google Sheets |
| Kegagalan | Tidak ada | Jika n8n mati, web otomatis memakai mode lokal |

## 4. Teks siap tempel (Bab 2.3.3 atau Pembahasan)
> Penelitian ini menggunakan n8n sebagai lapisan backend low-code yang menghubungkan antarmuka web dengan
> basis data Google Sheets. Antarmuka mengirim parameter anggaran dan profil prioritas dalam format JSON ke
> Webhook n8n; Code Node kemudian menyaring stok berstatus Ready, menerapkan pembobotan dinamis, menghitung nilai
> preferensi SAW, dan mengembalikan tiga unit teratas. Dengan pola ini, kredensial basis data tidak berada di sisi
> klien, pengelola toko dapat memperbarui harga dan stok langsung pada Google Sheets tanpa mengubah kode, dan akun
> serta riwayat percakapan tersinkron di berbagai perangkat. Sebagai mekanisme ketahanan, antarmuka menyediakan
> mode lokal yang menjalankan algoritma yang sama di browser apabila Webhook tidak dapat dijangkau; mode ini
> hanya berfungsi sebagai cadangan dan tidak dipakai dalam pengukuran waktu respons.

## 5. Hal yang perlu disesuaikan di naskah Word
- Naskah menyebut Code Node n8n menghitung SAW dan mengukur waktu respons ke Webhook. Pastikan pengujian skripsi
  dijalankan dengan **badge "Terhubung n8n + Sheets"** aktif. Hasil mode lokal jangan dicampur.
- Jika dosen menanyakan "kenapa tidak tanpa n8n saja?": jawab dengan poin 2-5 di atas (keamanan, lintas perangkat,
  pengelolaan data tanpa kode, dan sinkron pengukuran).


## Perubahan skema katalog dan testimoni (versi UI terbaru)

- Tab `Catalog` perlu memiliki kolom tambahan `Foto_URL`. URL ini dibaca dan ditulis oleh workflow n8n untuk menampilkan foto pada kartu katalog.
- Testimoni pada antarmuka website tidak lagi dikirim satu per satu melalui form. Website menampilkan folder Google Drive publik melalui embed folder. Isi `DRIVE_TESTIMONI_FOLDER_URL` pada `app.js` dan pastikan folder memiliki akses `Anyone with the link - Viewer`.
- Validasi browser diterapkan pada email, nama, kata sandi, serta data produk. Validasi di sisi browser membantu pengalaman penggunaan, tetapi pemeriksaan otoritatif tetap wajib dilakukan di backend.
