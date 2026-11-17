# BLUEPRINT SISTEM ERP: FINISHED GOODS PRE-DISPATCH VERIFICATION CHECKLIST
*(Pembaruan Sesuai Formulir Fisik Asli & Ketentuan Bisnis)*

> **Dokumen Resmi Acuan:** Checklist Verifikasi Status Produk Jadi Sebelum Pengiriman  
> **Nomor Dokumen Standar:** `003.00/0002/GDG/K` *(Bersifat Tetap)*  
> **Departemen / Gudang:** Gudang Kosmetik  
> **Peran Analis:** Senior ERP System Analyst & Business Process Architect  
> **Pendekatan Pengembangan:** Vibe Coding (Bertahap, Terstruktur, Terkendali)

---

## 📸 REFERENSI DOKUMEN FISIK ASLI

Berikut adalah foto dokumen fisik asli yang menjadi acuan mutlak tata letak antarmuka dan laporan cetak sistem:

![Dokumen Asli Formulir 003.00/0002/GDG/K](C:/Users/asus/.gemini/antigravity/brain/0e9d6883-cf01-4ae2-8a64-3fe2d7fb21aa/.user_uploaded/media_1794813460528_b7d00b55.jpg)

### Analisis Anatomi Formulir Fisik:
1. **Kepala Formulir (Header):**
   - Kiri: `Gudang: Kosmetik`
   - Tengah: `CHECKLIST VERIFIKASI STATUS PRODUK JADI SEBELUM PENGIRIMAN`
   - Kanan: `No. Dokumen : 003.00/0002/GDG/K`
2. **Tabel Verifikasi 17 Kolom (Grid Horizontal):**
   - Kolom 1 s/d 6 (Identitas Batch): `No`, `Tanggal`, `Nama Produk`, `Batch`, `No Analisa QC`, `Tanggal lulus QA`.
   - Kolom 7 s/d 14 (8 Parameter Mutu): `1`, `2`, `3`, `4`, `5`, `6`, `7`, `8` (Diisi `S` atau `TS`).
   - Kolom 15 s/d 17 (Pengesahan Per Baris): `Paraf Checker`, `Paraf SPV`, `Paraf APJ Distribusi`.
3. **Kaki Formulir (Footer):**
   - Kiri: Keterangan pemeriksaan Kriteria 1 sampai 4.
   - Kanan: Keterangan pemeriksaan Kriteria 5 sampai 8.
   - Petunjuk Pengisian: *"Isi satu baris untuk setiap produk dan nomor batch. Kolom 1–8 diisi S (Sesuai) atau TS (Tidak Sesuai)."*
   - Penomoran Halaman: `Halaman X dari Y` (Pojok kanan bawah).

---

## 1. KEPUTUSAN ATURAN BISNIS TERKONFIRMASI

Berdasarkan arahan Anda, 3 fondasi aturan bisnis telah ditetapkan secara definitif:

1. **Penomoran Dokumen Tetap (`Fixed Document Code`):**
   - Sistem **tidak membuat kode transaksi rumit** di tampilan fisik/PDF.
   - Seluruh lembar verifikasi selalu mencantumkan kode dokumen mutu resmi: `No. Dokumen : 003.00/0002/GDG/K`.
   - Untuk penelusuran di database, sistem menggunakan ID internal unik dan nomor lembar halaman (`Halaman X dari Y`).
2. **Kebijakan Ketidaksesuaian (TS) — OPSI B: RILIS PARSIAL (*Partial Batch Release*):**
   - Di industri kosmetik, satu lembar verifikasi dapat memuat 10–15 batch produk berbeda.
   - Jika satu baris batch memiliki nilai `TS` (misal: belum ada stempel QA Release atau nomor batch blur), **hanya batch tersebut yang berstatus `HOLD / TAHAN`**.
   - Baris-baris batch lain pada dokumen yang sama yang berstatus `S` (Sesuai pada seluruh 8 kriteria) **tetap dapat disetujui (*RELEASED*) dan diparaf oleh SPV & APJ Distribusi untuk segera dikirim**.
   - Dokumen dinyatakan tuntas (*Completed*) ketika seluruh baris telah memiliki kepastian status: baik `RELEASED` maupun `HOLD / REJECTED`.
3. **Format Pengesahan Paraf Digital:**
   - Tidak memerlukan *signature canvas* (coretan tangan mouse/layar sentuh) yang membebani antarmuka.
   - Kolom `Paraf Checker`, `Paraf SPV`, dan `Paraf APJ Distribusi` diisi otomatis oleh stempel digital terverifikasi:
     - Nama Terang Pegawai
     - Jabatan / Nomor Registrasi (SIPA untuk Apoteker)
     - Timestamp Server Waktu Persetujuan (Tanggal & Jam WIB)
   - Pada lembar cetak PDF, disertakan **QR Code Integritas** yang jika discan membuktikan keaslian paraf digital tersebut langsung dari database.

---

## 2. BUSINESS PROCESS FLOW (DENGAN RILIS PARSIAL)

```mermaid
flowchart TD
    Start([Mulai: Persiapan Muat Produk Jadi]) --> F1[Checker input baris produk & batch ke lembar dokumen 003.00/0002/GDG/K]
    F1 --> F2[Checker verifikasi 8 Kriteria per baris: K1 s/d K8]
    
    F2 --> F3{Apakah baris ada nilai TS?}
    F3 -- "Ya (Ada TS)" --> F3_TS[Checker wajib isi Catatan Kendala TS pada baris tsb]
    F3 -- "Tidak (Semua S)" --> F4[Checker membubuhkan Paraf Digital Checker pada baris]
    F3_TS --> F4
    
    F4 --> F5[Checker mengajukan lembar verifikasi ke SPV Gudang]
    F5 --> F6[SPV Gudang memeriksa fisik & kelengkapan data]
    
    F6 --> F7{Keputusan SPV per Baris}
    F7 -- "Perlu Koreksi Fisik/Data" --> F7_Ret[SPV Kembalikan lembar ke Checker + Catatan]
    F7_Ret --> F1
    F7 -- "Data Valid" --> F8[SPV membubuhkan Paraf Digital SPV]
    
    F8 --> F9[Lembar diajukan ke APJ Distribusi]
    F9 --> F10{Evaluasi Akhir APJ Distribusi per Baris}
    
    F10 -- "Baris Semua S (Sesuai)" --> F11[APJ Paraf: Status Baris = RELEASED / SIAP KIRIM]
    F10 -- "Baris Terdapat TS" --> F12[APJ Tandai: Status Baris = HOLD / JANGAN DIKIRIM]
    
    F11 --> F13[Dokumen difinalisasi & dikunci permanen]
    F12 --> F13
    
    F13 --> F14[Cetak PDF Formulir 003.00/0002/GDG/K berstempel QR Code]
    F14 --> F15[Barang fisik berstatus RELEASED dimuat ke armada ekspedisi]
    F15 --> End([Selesai])
```

---

## 3. WORKFLOW DETAIL PER ROLE (MODEL PARAF PER BARIS)

| Role | Tanggung Jawab & Aksi di Sistem | Hak Paraf |
| :--- | :--- | :--- |
| **Checker** | 1. Membuka lembar verifikasi baru.<br>2. Menambahkan baris produk, batch, no analisa QC, dan tanggal rilis QA.<br>3. Memeriksa fisik dan mengisi kolom 1–8 (`S` atau `TS`).<br>4. Jika memilih `TS`, wajib mengisi kolom keterangan kendala.<br>5. Mengklik tombol *"Paraf Checker"* untuk menandatangani baris secara digital.<br>6. Menyerahkan lembar ke antrean SPV. | Mengisi kolom **Paraf Checker** pada baris yang ia periksa. |
| **SPV Gudang** | 1. Memeriksa antrean verifikasi gudang.<br>2. Melakukan *cross-check* fisik sampling dan akurasi batch di lapangan.<br>3. Jika data valid, mengklik *"Paraf SPV"* (dapat dilakukan per baris atau sekaligus satu lembar).<br>4. Jika ada ketidaksesuaian yang salah input oleh Checker, dapat mengembalikan (*Return*) ke Checker. | Mengisi kolom **Paraf SPV** setelah meyakini keabsahan sampling gudang. |
| **APJ Distribusi** | 1. Memeriksa kepatuhan regulasi, legalitas nomor analisa QC, masa kedaluwarsa, dan status rilis QA.<br>2. **Menerapkan Rilis Parsial (Opsi B):**<br>&nbsp;&nbsp;&bull; Baris yang 100% `S` disetujui $\rightarrow$ Paraf APJ membubuhkan status **`RELEASED`**.<br>&nbsp;&nbsp;&bull; Baris yang memiliki `TS` ditandai $\rightarrow$ Status **`HOLD`** (tidak boleh jalan).<br>3. Mengunci lembar checklist secara permanen (*Final Approval*). | Mengisi kolom **Paraf APJ Distribusi** sebagai otorisasi akhir pelepasan produk. |
| **Admin** | Mengelola master produk jadi, master pengguna/role, dan memantau audit trail log. | Tidak memiliki hak membubuhkan paraf verifikasi mutu. |

---

## 4. DAFTAR SELURUH HALAMAN APLIKASI

1. **`/login`** — Masuk sistem menggunakan kredensial email/kata sandi Supabase.
2. **`/dashboard`** — Panel ringkasan: jumlah lembar menunggu paraf SPV, menunggu paraf APJ, dan riwayat dokumen selesai.
3. **`/checklists`** — Tabel master seluruh lembar verifikasi dokumen `003.00/0002/GDG/K` dengan indikator status (*Draft*, *Menunggu SPV*, *Menunggu APJ*, *Final*).
4. **`/checklists/new`** — Halaman pengisian formulir verifikasi baru (tabel interaktif 17 kolom).
5. **`/checklists/:id`** — Halaman tinjauan detail, validasi baris, pembubuhan paraf digital (Checker, SPV, APJ), dan riwayat catatan.
6. **`/checklists/:id/print`** — Tampilan format siap cetak PDF yang 100% presisi dengan formulir fisik asli.
7. **`/master/products`** — Halaman katalog master produk kosmetik (Admin).
8. **`/admin/users`** — Halaman manajemen akun, role (Checker, SPV, APJ, Admin), dan NIP/SIPA (Admin).
9. **`/admin/audit-logs`** — Log audit pencatatan perubahan data (Admin & APJ).

---

## 5. STRUKTUR MENU BERDASARKAN ROLE

```
[NAVIGASI APLIKASI ERP]
   ├── CHECKER
   │     ├── 📊 Beranda (Tugas Pemeriksaan)
   │     ├── ➕ Buat Formulir Verifikasi Baru
   │     └── 📋 Riwayat Formulir Saya
   │
   ├── SPV GUDANG
   │     ├── 📊 Beranda Supervisor
   │     ├── 📥 Antrean Paraf SPV (Verifikasi Fisik)
   │     └── 📋 Arsip Verifikasi Gudang
   │
   ├── APJ DISTRIBUSI
   │     ├── 📊 Beranda APJ (Otorisasi Rilis)
   │     ├── 📥 Antrean Otorisasi APJ (Pelepasan Batch)
   │     ├── 📋 Arsip Dokumen Pengiriman Resmi
   │     └── 🛡️ Jejak Audit BPOM/CPKB
   │
   └── ADMIN
         ├── 📊 Panel Kontrol Sistem
         ├── 📋 Seluruh Dokumen Verifikasi
         ├── 📦 Master Produk Kosmetik
         ├── 👥 Kelola Pengguna & Hak Akses
         └── 🛡️ Audit Trail Sistem
```

---

## 6. DAFTAR FITUR RINCI SETIAP HALAMAN

### Fitur Utama Form Verifikasi (`/checklists/new` & `/checklists/:id`)
* **Header Tetap:**
  * Label `Gudang: Kosmetik` di kiri atas.
  * Judul `CHECKLIST VERIFIKASI STATUS PRODUK JADI SEBELUM PENGIRIMAN` di tengah.
  * Nomor Dokumen `003.00/0002/GDG/K` di kanan atas.
  * Nomor Halaman otomatis: Menghitung baris (1 lembar menampung hingga 15–20 baris; jika lebih, otomatis memecah menjadi Halaman 1 dari 2, Halaman 2 dari 2, dst.).
* **Tabel Interaktif 17 Kolom (Grid Responsif):**
  * Baris dapat ditambah secara dinamis (*+ Tambah Baris*).
  * Pemilihan produk terhubung dengan autocomplete Master Produk.
  * Kolom 1 s/d 8 menggunakan toggle/radio button ringkas `S` / `TS` (default: belum terpilih).
  * **Highlight Visual Otomatis:** Baris yang berisi pilihan `TS` otomatis diberi aksen warna peringatan (oranye/merah muda) dan membuka kolom catatan kendala.
* **Mekanisme Paraf Digital Per Baris:**
  * Tombol aksi cepat: *"Paraf Semua Baris Saya"* atau *"Paraf Baris Per Baris"*.
  * Ketika Checker, SPV, atau APJ mengklik paraf, kolom terkait langsung menampilkan identitas stempel digital (Nama Pegawai + Tanggal & Jam).

---

## 7. ATURAN BISNIS LENGKAP (BUSINESS RULES)

* **BR-01 (Identitas Dokumen):** Seluruh dokumen fisik dan PDF wajib memuat teks baku `No. Dokumen : 003.00/0002/GDG/K` dan `Gudang: Kosmetik`.
* **BR-02 (Granularitas Baris):** Setiap baris merepresentasikan 1 kombinasi unik antara produk dan nomor bets.
* **BR-03 (Mandatori 8 Kriteria):** Kolom 1 sampai 8 wajib diisi `S` atau `TS`. Tidak boleh ada kolom kriteria yang dibiarkan kosong sebelum diajukan.
* **BR-04 (Rilis Parsial — Opsi B):**
  * Baris dengan 8 kriteria bernilai `S` dapat diberi status `RELEASED` oleh APJ dan boleh dimuat ke armada kirim.
  * Baris yang memiliki minimal satu nilai `TS` wajib memiliki keterangan kendala dan diberi status `HOLD` oleh APJ. Produk fisik untuk baris ini **dilarang dikeluarkan dari gudang**.
* **BR-05 (Pemisahan Paraf / Segregation of Duties):**
  * Checker, SPV, dan APJ harus merupakan pengguna yang berbeda pada lembar dokumen yang sama.
* **BR-06 (Urutan Pembubuhan Paraf):**
  * Paraf SPV hanya dapat dibubuhkan jika baris telah diparaf oleh Checker.
  * Paraf APJ hanya dapat dibubuhkan jika baris telah diverifikasi dan diparaf oleh SPV.
* **BR-07 (Immutability):**
  * Begitu APJ menandatangani paraf final dan menutup dokumen, seluruh lembar dikunci secara permanen di database. Perubahan tidak dapat dilakukan tanpa prosedur revisi resmi.
* **BR-08 (Integritas Jam):**
  * Waktu paraf diambil dari jam server PostgreSQL (WIB), bukan dari perangkat lokal pengguna.

---

## 8. STATUS TRANSAKSI & STATUS BARIS

Pada arsitektur Rilis Parsial (Opsi B), terdapat **dua level status**:

### Level 1: Status Lembar Dokumen (Document Status)
```
DRAFT ──► SUBMITTED_SPV ──► SUBMITTED_APJ ──► COMPLETED (FINAL)
  │             │                 │
  ▼             ▼                 ▼
CANCELLED   RETURNED_TO_CHECKER   RETURNED_TO_SPV
```

### Level 2: Status Baris Batch (Row Item Status)
Setiap baris batch memiliki siklus independen:
1. `PENDING_CHECK`: Baru dibuat, menunggu pemeriksaan Checker.
2. `CHECKED`: Checker selesai memeriksa 8 kriteria dan membubuhkan Paraf Checker.
3. `SPV_VERIFIED`: SPV selesai memeriksa dan membubuhkan Paraf SPV.
4. `RELEASED` *(Lolos)*: APJ menyetujui pelepasan produk karena 8 kriteria `S` $\rightarrow$ **Boleh Dikirim**.
5. `HOLD` *(Tertahan)*: APJ menahan batch karena terdapat kriteria `TS` $\rightarrow$ **Karantina / Tidak Boleh Dikirim**.

---

## 9. STRUKTUR DATABASE KONSEPTUAL

Database Supabase (PostgreSQL) dirancang khusus untuk mengakomodasi paraf per baris dan status rilis parsial:

1. **`profiles`:** Data user (ID, Nama Lengkap, Role, NIP/SIPA, Jabatan).
2. **`products`:** Master data produk kosmetik (Kode, Nama Produk, Bentuk/Jenis Kemasan).
3. **`checklists`:** Header lembar dokumen (`id`, `doc_code = '003.00/0002/GDG/K'`, `warehouse_name = 'Kosmetik'`, `status`, `page_number`, `created_by`, `created_at`).
4. **`checklist_rows`:** Data 17 kolom formulir per baris:
   - `id`, `checklist_id`, `row_no`, `inspection_date`
   - `product_id`, `batch_number`, `qc_analysis_no`, `qa_release_date`
   - `crit_1`, `crit_2`, `crit_3`, `crit_4`, `crit_5`, `crit_6`, `crit_7`, `crit_8` (`'S'` atau `'TS'`)
   - `notes_if_ts` (Keterangan kendala jika ada TS)
   - `checker_paraf_by`, `checker_paraf_at`
   - `spv_paraf_by`, `spv_paraf_at`
   - `apj_paraf_by`, `apj_paraf_at`
   - `row_dispatch_status` (`'PENDING'`, `'RELEASED'`, `'HOLD'`)
5. **`audit_logs`:** Tabel penelusuran audit perubahan data tamper-proof.

---

## 10. ENTITY RELATIONSHIP DIAGRAM (ERD)

```mermaid
erDiagram
    profiles ||--o{ checklists : "creates"
    profiles ||--o{ checklist_rows : "parafs (checker/spv/apj)"
    products ||--o{ checklist_rows : "identifies"
    checklists ||--|{ checklist_rows : "contains rows"
    checklists ||--o{ audit_logs : "records"

    profiles {
        uuid id PK
        string full_name
        string role "ADMIN, CHECKER, SPV, APJ"
        string nip_or_sipa
        boolean is_active
        timestamp created_at
    }

    products {
        uuid id PK
        string product_code UK
        string product_name
        string packaging_type
        boolean is_active
    }

    checklists {
        uuid id PK
        string doc_code "003.00/0002/GDG/K"
        string warehouse_name "Kosmetik"
        string status "DRAFT, SUBMITTED_SPV, SUBMITTED_APJ, COMPLETED, CANCELLED"
        integer current_page
        integer total_pages
        uuid created_by FK
        timestamp created_at
        timestamp finalized_at
    }

    checklist_rows {
        uuid id PK
        uuid checklist_id FK
        integer row_no
        date inspection_date
        uuid product_id FK
        string batch_number
        string qc_analysis_no
        date qa_release_date
        string crit_1 "S / TS"
        string crit_2 "S / TS"
        string crit_3 "S / TS"
        string crit_4 "S / TS"
        string crit_5 "S / TS"
        string crit_6 "S / TS"
        string crit_7 "S / TS"
        string crit_8 "S / TS"
        text notes_if_ts
        uuid checker_paraf_by FK
        timestamp checker_paraf_at
        uuid spv_paraf_by FK
        timestamp spv_paraf_at
        uuid apj_paraf_by FK
        timestamp apj_paraf_at
        string row_dispatch_status "PENDING, RELEASED, HOLD"
    }

    audit_logs {
        uuid id PK
        uuid record_id
        string action
        uuid performed_by FK
        jsonb old_values
        jsonb new_values
        timestamp timestamp
    }
```

---

## 11. RINCIAN RELASI & KAMUS DATA ANTAR TABEL

* **`checklists` ke `checklist_rows`:** Hubungan *One-to-Many*. Satu lembar formulir menampung 1 sampai 20 baris item.
* **Denormalisasi Cerdas Kolom Kriteria (crit_1 s/d crit_8):**  
  Alih-alih membuat tabel terpisah untuk 8 kriteria yang memperlambat query, 8 kriteria disimpan langsung sebagai kolom `crit_1` sampai `crit_8` dengan tipe `VARCHAR(2)` (`CHECK (crit_x IN ('S', 'TS'))`). Ini mencerminkan langsung struktur fisik kolom 1 sampai 8 pada kertas aslinya.
* **Penyimpanan Paraf Digital:**  
  Setiap baris mencatat Foreign Key ke `profiles(id)` dan timestamp waktu paraf:
  - `checker_paraf_by` + `checker_paraf_at`
  - `spv_paraf_by` + `spv_paraf_at`
  - `apj_paraf_by` + `apj_paraf_at`

---

## 12. RANCANGAN AUDIT TRAIL & INTEGRITAS DATA

Setiap kali terjadi pembubuhan paraf atau perubahan status baris (misal dari `PENDING` menjadi `RELEASED` atau `HOLD`), trigger database PostgreSQL secara otomatis mencatat riwayat perubahan tersebut ke dalam tabel `audit_logs` tanpa dapat dimanipulasi atau dihapus oleh siapapun.

Format Log Audit JSON:
```json
{
  "event": "ROW_APJ_PARAF_RELEASED",
  "row_id": "8f3b2d1c-...",
  "batch_number": "24K01A",
  "product_name": "Facial Wash Brightening 100ml",
  "status_sebelumnya": "SPV_VERIFIED",
  "status_baru": "RELEASED",
  "apj_actor": "Apt. Siti Rahmawati, S.Farm (SIPA: 19920101/SIPA/2024)",
  "timestamp": "2026-11-16T14:20:00+07:00"
}
```

---

## 13. RANCANGAN KEAMANAN & ROW LEVEL SECURITY (RLS)

1. **Aturan Baris Checker:**
   - Checker hanya boleh mengisi dan mengubah data baris jika status dokumen `DRAFT` atau `RETURNED_TO_CHECKER`.
   - Checker hanya dapat mengisi kolom `checker_paraf_by` dengan ID akun miliknya sendiri.
2. **Aturan Baris SPV:**
   - SPV hanya dapat mengupdate kolom `spv_paraf_by` dan `spv_paraf_at` jika dokumen berstatus `SUBMITTED_SPV`.
   - SPV tidak dapat memodifikasi isi data batch atau kriteria pemeriksaan.
3. **Aturan Baris APJ:**
   - APJ hanya dapat menentukan status `row_dispatch_status` (`RELEASED` atau `HOLD`) dan membubuhkan `apj_paraf_by` jika dokumen berstatus `SUBMITTED_APJ`.
4. **Proteksi Pasca-Final:**
   - Ketika status dokumen berubah menjadi `COMPLETED`, seluruh baris menjadi **Read-Only total** di level database PostgreSQL.

---

## 14. RANCANGAN FORMAT PDF RESMI

Tata letak PDF dirancang mencerminkan 100% dokumen fisik asli pada foto:

```
+----------------------------------------------------------------------------------------------------------------------------------------------------+
| Gudang: Kosmetik                     CHECKLIST VERIFIKASI STATUS PRODUK JADI SEBELUM PENGIRIMAN                      No. Dokumen: 003.00/0002/GDG/K|
+----+------------+----------------------+-------+---------------+---------------+---+---+---+---+---+---+---+---+---------------+---------------+---+
| No |  Tanggal   |     Nama Produk      | Batch | No Analisa QC |Tgl Lulus QA   | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Paraf Checker |   Paraf SPV   |...|
+----+------------+----------------------+-------+---------------+---------------+---+---+---+---+---+---+---+---+---------------+---------------+---+
| 1  | 16/11/2026 | Facial Wash 100ml    | 24K01A| QC-KOS-1142   | 15/11/2026    | S | S | S | S | S | S | S | S |  [Budi - OK]  |  [Agus - OK]  |...|
| 2  | 16/11/2026 | Acne Serum 20ml      | 24K02B| QC-KOS-1150   | 15/11/2026    | S | S | S | S | TS| S | S | S |  [Budi - TS]  |  [Agus - TS]  |...|
|    |            |                      |       |               |               |   |   |   |   |   |   |   |   |               |               |   |
+----+------------+----------------------+-------+---------------+---------------+---+---+---+---+---+---+---+---+---------------+---------------+---+
| Keterangan pemeriksaan:                                                       5. Produk terdapat stemple QA Release pada label released.           |
| 1. Nama produk dan kemasan sesuai.                                            6. Produk tidak berlabel karantina.                                  |
| 2. Nomor bets sesuai.                                                         7. Produk tidak berlabel reject.                                     |
| 3. Produk belum kedaluwarsa.                                                  8. Status produk pada label dan catatan persediaan sudah released.   |
| 4. No Analisa QC sesuai.                                                                                                                           |
| Isi satu baris untuk setiap produk dan nomor batch. Kolom 1-8 diisi S atau TS.                                             Halaman 1 dari 1        |
| [QR CODE INTEGRITAS DOKUMEN] Verifikasi Digital Sistem ERP Pre-Dispatch                                                                            |
+----------------------------------------------------------------------------------------------------------------------------------------------------+
```

---

## 15. ROADMAP PENGEMBANGAN BERTAHAP (VIBE CODING)

```
[Tahap 1: Blueprint Final & Validasi Foto Asli] <--- SELESAI (KITA DI SINI)
   │
   ▼
[Tahap 2: Setup Lingkungan Lokal Offline]
   ├── Verifikasi Docker Desktop di Windows
   ├── Inisialisasi Proyek: React + Vite + Tailwind CSS
   ├── Inisialisasi Supabase Local via Supabase CLI (`supabase init`)
   └── Pembuatan file konfigurasi koneksi (.env.local)
   │
   ▼
[Tahap 3: Konstruksi Database & Migration]
   ├── Script SQL pembuatan tabel profiles, products, checklists, checklist_rows
   ├── Script Trigger PostgreSQL untuk Audit Trail
   └── Kebijakan Row Level Security (RLS) untuk 4 Role
   │
   ▼
[Tahap 4: Antarmuka Form 17 Kolom & Input Dinamis]
   ├── Komponen Tabel 17 Kolom (Mirip Dokumen Kertas)
   ├── Input Toggle S/TS untuk Kriteria 1–8 + Catatan jika TS
   └── Indikator Visual Rilis Parsial (Warna Baris Released vs Hold)
   │
   ▼
[Tahap 5: Implementasi Workflow Paraf Digital & Approval]
   ├── Alur Paraf Checker ──► Paraf SPV ──► Paraf APJ
   ├── Logika Rilis Parsial (Item S = Released, Item TS = Hold)
   └── Penguncian status final
   │
   ▼
[Tahap 6: Generator Laporan PDF & Fitur Cetak]
   ├── Replikasi 1:1 format dokumen 003.00/0002/GDG/K ke PDF
   └── Integrasi QR Code Validasi Keaslian
   │
   ▼
[Tahap 7: Testing Lokal, Migrasi ke Supabase Cloud & Cloudflare]
   ├── Uji simulasi alur gudang kosmetik tanpa internet
   ├── Migrasi skema database ke Supabase Cloud
   └── Deploy frontend ke Cloudflare Pages
```

---
*Blueprint Tahap 1 telah diperbarui dan dikunci sesuai dokumen fisik resmi `003.00/0002/GDG/K` dan preferensi bisnis Anda. Menunggu instruksi untuk memulai Tahap 2.*
