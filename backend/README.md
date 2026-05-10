# 🏥 Sistem Pakar Appendicitis — Forward Chaining

Backend Express.js untuk sistem pakar diagnosa **kemungkinan appendicitis** menggunakan metode **Rule-Based Forward Chaining** (penalaran maju berbasis aturan).

---

## 📐 Arsitektur

```
expert-system/
├── server.js          # Entry point Express
├── routes/
│   └── api.js         # Route handler & validasi input
└── src/
    └── engine.js      # Forward Chaining Inference Engine + Knowledge Base
```

---

## 🧠 Metode Inferensi: Forward Chaining

Mesin inferensi bekerja dengan **data-driven reasoning**:

1. Working Memory diinisialisasi dengan fakta gejala dari user
2. Setiap iterasi: semua rule diperiksa kondisinya terhadap working memory
3. Rule yang semua kondisinya terpenuhi → **diaktifkan (fired)**, konklusinya ditambahkan ke working memory
4. Proses berulang hingga tidak ada rule baru yang bisa diaktifkan
5. Hasil akhir dibaca dari fakta `Diagnosa` di working memory

### Hierarki Derivasi

```
Input Gejala Primitif
        │
        ▼
  [R6–R9]  Pola Nyeri  ←─────────────────────────────┐
  [R10–R13] Nausea     ← nyeri, tekanan, nausea, dll  │
  [R14–R16] Leukosit   ← darah lab                    │
  [R17–R18] Demam      ← suhu tubuh                   │
        │                                              │
        ▼
  [R1–R5]  Diagnosa Final
  (appendicitis / bukan_appendicitis)
```

---

## 🚀 Cara Menjalankan

```bash
npm install
node server.js
```

Server berjalan di `http://localhost:3000`

---

## 📡 API Endpoints

### `GET /api/questions`
Mengembalikan daftar pertanyaan gejala yang harus diisi user.

---

### `POST /api/diagnose`
Kirim fakta gejala dan dapatkan hasil diagnosa + trace reasoning.

**Request Body:**
```json
{
  "facts": {
    "nyeri_di_bagian_perut": "berpindah_dari_pusar_ke_kanan_bawah",
    "perut_kanan_bawah_sakit_saat_ditekan": "iya",
    "saat_tekanan_sebelumnya_dilepas_lebih_sakit": "iya",
    "sering_berkeinginan_untuk_muntah": "iya",
    "perut_terasa_tidak_nyaman": "iya",
    "muntah": "tidak",
    "leukosit_tinggi": "iya",
    "leukosit_shift_to_the_left": "tidak",
    "suhu_tubuh_tinggi": "iya"
  }
}
```

**Nilai yang Valid:**

| Field | Nilai Valid |
|-------|-------------|
| `nyeri_di_bagian_perut` | `berpindah_dari_pusar_ke_kanan_bawah`, `tidak` |
| `perut_kanan_bawah_sakit_saat_ditekan` | `iya`, `tidak` |
| `saat_tekanan_sebelumnya_dilepas_lebih_sakit` | `iya`, `tidak` |
| `sering_berkeinginan_untuk_muntah` | `iya`, `tidak` |
| `perut_terasa_tidak_nyaman` | `iya`, `tidak` |
| `muntah` | `iya`, `tidak` |
| `leukosit_tinggi` | `iya`, `tidak`, `belum_test` |
| `leukosit_shift_to_the_left` | `iya`, `tidak`, `belum_test` |
| `suhu_tubuh_tinggi` | `iya`, `tidak` |

**Response:**
```json
{
  "success": true,
  "input": { "...": "..." },
  "result": {
    "diagnosa": "appendicitis",
    "recommendation": "Kemungkinan Appendicitis",
    "confidence": "Tinggi",
    "explanation": "...",
    "intermediary": {
      "polaNyeri": "khas_appendicitis",
      "nausea": "iya",
      "leukosit": "iya",
      "demam": "iya"
    }
  },
  "reasoning": {
    "firedRules": [
      { "id": "R6", "description": "...", "conclusion": { "fact": "Pola Nyeri", "value": "khas_appendicitis" } }
    ],
    "totalRulesFired": 5,
    "trace": [ "..." ]
  }
}
```

---

### `GET /api/rules`
Menampilkan semua rule dalam knowledge base.

---

### `GET /api/health`
Health check endpoint.

---

## 📋 Knowledge Base (18 Rules)

| Rule | Kondisi | Konklusi |
|------|---------|----------|
| R1 | Pola Nyeri=khas + Nausea=iya | **appendicitis** |
| R2 | Pola Nyeri=khas + Nausea=tidak + Leukosit=iya | **appendicitis** |
| R3 | Pola Nyeri=khas + Nausea=tidak + Leukosit=tidak + Demam=iya | **appendicitis** |
| R4 | Pola Nyeri=khas + Nausea=tidak + Leukosit=tidak + Demam=tidak | **bukan_appendicitis** |
| R5 | Pola Nyeri=tidak_khas | **bukan_appendicitis** |
| R6 | nyeri berpindah pusar→kanan bawah | Pola Nyeri=khas |
| R7 | tidak ada perpindahan + sakit ditekan + lebih sakit dilepas | Pola Nyeri=khas |
| R8 | tidak ada perpindahan + sakit ditekan + tidak lebih sakit dilepas | Pola Nyeri=tidak_khas |
| R9 | tidak ada perpindahan + tidak sakit ditekan | Pola Nyeri=tidak_khas |
| R10 | sering ingin muntah | Nausea=iya |
| R11 | perut tidak nyaman + tidak ingin muntah + muntah | Nausea=iya |
| R12 | perut tidak nyaman + tidak ingin muntah + tidak muntah | Nausea=tidak |
| R13 | perut nyaman + tidak ingin muntah | Nausea=tidak |
| R14 | Leukosit >10.000 | Leukosit=iya |
| R15 | Leukosit normal + shift to left | Leukosit=iya |
| R16 | Leukosit normal + tidak shift to left | Leukosit=tidak |
| R17 | suhu tinggi | Demam=iya |
| R18 | suhu normal | Demam=tidak |

---

## ⚠️ Disclaimer

Sistem ini adalah **alat bantu pendukung keputusan** dan **bukan pengganti diagnosis dokter**. Selalu konsultasikan kondisi kesehatan Anda kepada tenaga medis yang berwenang.