# Perubahan 88Sphone Web

## Yang diubah

- Validasi login dan registrasi: format email, panjang nama, dan batas panjang kata sandi.
- Validasi Dashboard Owner untuk produk: nama, spesifikasi, harga, bobot SAW, dan URL foto HTTPS. Pengecekan juga ditambahkan pada Code node n8n.
- Katalog menerima `Foto_URL`, menyimpan/membaca URL melalui Google Sheets, dan menampilkan foto pada kartu produk. Foto Google Drive dengan tautan berbagi didukung jika file dapat dilihat publik.
- Form upload testimoni dihapus. Halaman Testimoni menggunakan tampilan folder Google Drive (grid) dan ikut berubah otomatis saat file ditambah/dihapus di folder.
- Footer menampilkan tahun otomatis berdasarkan tahun browser.

## Konfigurasi yang masih harus diisi

1. Buka `app.js` dan isi `DRIVE_TESTIMONI_FOLDER_URL` dengan URL folder Google Drive yang akan digunakan. Pertahankan seluruh URL termasuk `resourcekey` bila ada.
2. Atur folder Drive menjadi **Anyone with the link / Siapa saja yang memiliki link — Viewer**.
3. Tambahkan header kolom `Foto_URL` pada tab `Catalog` di Google Sheets, setelah kolom `Status`.
4. Import ulang file `88Sphone Web Storefront & SAW Chatbot Backend.json` ke n8n (atau perbarui workflow yang aktif), lalu aktifkan workflow.

Sebelum langkah 1 dan 3 selesai, testimoni Drive belum akan muncul dan foto produk belum bisa tersimpan ke Google Sheets. File frontend dan workflow sudah menyiapkan dukungan untuk keduanya.
