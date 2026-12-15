# PictTwoPDF

## Jalankan

1. Salin `.env.example` menjadi `.env`.
2. Isi `MIDTRANS_SERVER_KEY` dan `MIDTRANS_MERCHANT_ID`.
3. Jalankan `npm start`.
4. Buka `http://127.0.0.1:4173`.

Gunakan Midtrans sandbox terlebih dahulu. Jangan pernah menaruh Server Key di file JavaScript atau halaman HTML.

## QRIS Dana

- Simpan QRIS asli yang diterbitkan aplikasi Dana Bisnis sebagai `dana-qris.png` di folder web. Gambar QR harus merupakan QR merchant milik Anda; QR code yang dibuat dari nomor telepon biasa tidak akan menerima pembayaran.
- Atau isi payload QRIS resmi pada `DANA_QRIS_STRING`.
- Nomor penerima QRIS yang ditampilkan: `085135893891`.
- QR statis Dana tidak memverifikasi pembayaran otomatis dan mungkin tidak membawa nominal transaksi. Verifikasi pesanan secara manual sebelum mengaktifkan Premium.
- Endpoint `/api/payment/qris` hanya tersedia saat aplikasi dijalankan melalui `npm start`; server statis saja akan mengembalikan 404.
