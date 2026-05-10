const express = require("express");
const cors = require("cors");
const apiRouter = require("./routes/api");

const app = express();
const PORT = process.env.PORT || 3000;

// =============================================
// Middleware
// =============================================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logger
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
});

// =============================================
// Routes
// =============================================
app.use("/api", apiRouter);

// Root info
app.get("/", (req, res) => {
  res.json({
    name: "Sistem Pakar Appendicitis - Forward Chaining",
    version: "1.0.0",
    description:
      "Rule-based expert system untuk deteksi kemungkinan appendicitis menggunakan metode forward chaining",
    endpoints: {
      "POST /api/diagnose": "Kirim fakta gejala dan dapatkan hasil diagnosa",
      "GET /api/questions": "Dapatkan daftar pertanyaan untuk pengisian gejala",
      "GET /api/rules": "Lihat semua rule dalam knowledge base",
      "GET /api/health": "Health check",
    },
    exampleInput: {
      facts: {
        nyeri_di_bagian_perut: "berpindah_dari_pusar_ke_kanan_bawah",
        perut_kanan_bawah_sakit_saat_ditekan: "iya",
        saat_tekanan_sebelumnya_dilepas_lebih_sakit: "iya",
        sering_berkeinginan_untuk_muntah: "iya",
        perut_terasa_tidak_nyaman: "iya",
        muntah: "tidak",
        leukosit_tinggi: "iya",
        leukosit_shift_to_the_left: "tidak",
        suhu_tubuh_tinggi: "iya",
      },
    },
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route '${req.path}' tidak ditemukan` });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ success: false, error: "Internal server error" });
});

// =============================================
// Start Server
// =============================================
app.listen(PORT, () => {
  console.log(`\n🏥 Sistem Pakar Appendicitis - Forward Chaining`);
  console.log(`📡 Server berjalan di http://localhost:${PORT}`);
  console.log(`📋 API Endpoints:`);
  console.log(`   GET  http://localhost:${PORT}/api/questions`);
  console.log(`   POST http://localhost:${PORT}/api/diagnose`);
  console.log(`   GET  http://localhost:${PORT}/api/rules`);
  console.log(`   GET  http://localhost:${PORT}/api/health\n`);
});

module.exports = app;