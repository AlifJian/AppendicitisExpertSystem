const express = require("express");
const router = express.Router();
const { forwardChain, getRules, CF_THRESHOLD } = require("../src/engine");

// =============================================
// Daftar gejala primitif & nilai valid
// =============================================
const SYMPTOM_META = {
  nyeri_di_bagian_perut: {
    validValues: ["berpindah_dari_pusar_ke_kanan_bawah", "tidak"],
  },
  perut_kanan_bawah_sakit_saat_ditekan: { validValues: ["iya", "tidak"] },
  saat_tekanan_sebelumnya_dilepas_lebih_sakit: { validValues: ["iya", "tidak"] },
  sering_berkeinginan_untuk_muntah: { validValues: ["iya", "tidak"] },
  perut_terasa_tidak_nyaman: { validValues: ["iya", "tidak"] },
  muntah: { validValues: ["iya", "tidak"] },
  leukosit_tinggi: { validValues: ["iya", "tidak", "belum_test"] },
  leukosit_shift_to_the_left: { validValues: ["iya", "tidak", "belum_test"] },
  suhu_tubuh_tinggi: { validValues: ["iya", "tidak"] },
};

const REQUIRED_SYMPTOMS = Object.keys(SYMPTOM_META);

/**
 * Validasi struktur input facts
 * Input bisa dalam dua format:
 *   1. Legacy  : { factName: "value" }                        → cf_user default 1.0
 *   2. CF Mode : { factName: { value: "...", cf_user: 0.8 } } → cf_user dari user
 */
function parseAndValidateFacts(rawFacts) {
  const errors = [];
  const parsed = {}; // { factName: { value, cf_user } }

  for (const key of REQUIRED_SYMPTOMS) {
    if (!(key in rawFacts)) {
      errors.push(`Field wajib tidak ditemukan: '${key}'`);
      continue;
    }

    const raw = rawFacts[key];
    let value, cf_user;

    if (typeof raw === "string") {
      // Format legacy
      value = raw;
      cf_user = 1.0;
    } else if (typeof raw === "object" && raw !== null) {
      // Format CF
      value = raw.value;
      cf_user = raw.cf_user;

      if (value === undefined) {
        errors.push(`'${key}.value' wajib diisi`);
        continue;
      }
      if (cf_user === undefined || cf_user === null) {
        errors.push(`'${key}.cf_user' wajib diisi (skala 0.0 – 1.0)`);
        continue;
      }
      const cfNum = Number(cf_user);
      if (isNaN(cfNum) || cfNum < 0 || cfNum > 1) {
        errors.push(`'${key}.cf_user' harus angka antara 0.0 dan 1.0, diterima: ${cf_user}`);
        continue;
      }
      cf_user = cfNum;
    } else {
      errors.push(`Format tidak valid untuk '${key}'. Gunakan string atau { value, cf_user }`);
      continue;
    }

    // Validasi nilai
    const validValues = SYMPTOM_META[key].validValues;
    if (!validValues.includes(value)) {
      errors.push(
        `Nilai tidak valid untuk '${key}': '${value}'. Harus salah satu dari: [${validValues.join(", ")}]`
      );
      continue;
    }

    parsed[key] = { value, cf_user };
  }

  return { parsed, errors };
}

/**
 * Normalisasi: 'belum_test' → value 'tidak', cf_user turun ke 0.3
 * (data tidak ada = sedikit bukti negatif)
 */
function normalizeFacts(parsed) {
  const normalized = {};
  for (const [k, v] of Object.entries(parsed)) {
    if (v.value === "belum_test") {
      normalized[k] = { value: "tidak", cf_user: v.cf_user };
    } else {
      normalized[k] = { ...v };
    }
  }
  return normalized;
}

/**
 * Buat label kepastian berdasarkan nilai CF
 */
function cfLabel(cf) {
  if (cf >= 0.8) return "Sangat Yakin";
  if (cf >= 0.6) return "Yakin";
  if (cf >= 0.4) return "Cukup Yakin";
  if (cf >= 0.2) return "Kurang Yakin";
  return "Tidak Yakin";
}

// =============================================
// POST /api/diagnose
// =============================================
// Input body format:
// {
//   "facts": {
//     "nyeri_di_bagian_perut": { "value": "berpindah_dari_pusar_ke_kanan_bawah", "cf_user": 0.8 },
//     "suhu_tubuh_tinggi":     { "value": "iya", "cf_user": 1.0 },
//     ...
//   }
// }
// Atau format legacy (cf_user default 1.0):
// {
//   "facts": {
//     "nyeri_di_bagian_perut": "berpindah_dari_pusar_ke_kanan_bawah",
//     ...
//   }
// }
// =============================================
router.post("/diagnose", (req, res) => {
  const { facts } = req.body;

  if (!facts || typeof facts !== "object") {
    return res.status(400).json({
      success: false,
      error: "Body harus mengandung field 'facts' berupa object",
    });
  }

  // Parse & validasi
  const { parsed, errors } = parseAndValidateFacts(facts);
  if (errors.length > 0) {
    return res.status(422).json({
      success: false,
      error: "Validasi input gagal",
      details: errors,
    });
  }

  // Normalisasi belum_test
  const normalizedFacts = normalizeFacts(parsed);

  try {
    const result = forwardChain(normalizedFacts);

    // ── Susun ringkasan input CF ──
    const inputSummary = {};
    for (const [k, v] of Object.entries(normalizedFacts)) {
      inputSummary[k] = {
        value: v.value,
        cf_user: v.cf_user,
        cf_label: cfLabel(v.cf_user),
        was_normalized: parsed[k].value === "belum_test",
      };
    }

    // ── Ringkasan fakta antara ──
    const intermediarySummary = {};
    for (const [k, v] of Object.entries(result.intermediary)) {
      if (v) {
        intermediarySummary[k] = {
          ...v,
          cf_label: cfLabel(v.cf),
        };
      }
    }

    // ── Rekomendasi ──
    let recommendation, explanation;
    const cf = result.cf_diagnosa;

    if (result.diagnosa === "appendicitis") {
      recommendation = "Kemungkinan Appendicitis";
      explanation = `Sistem pakar menyimpulkan adanya indikasi appendicitis dengan tingkat keyakinan ${(cf * 100).toFixed(1)}% (${cfLabel(cf)}). Segera konsultasikan ke dokter atau IGD terdekat.`;
    } else if (result.diagnosa === "bukan_appendicitis") {
      recommendation = "Kemungkinan Bukan Appendicitis";
      explanation = `Sistem pakar menyimpulkan bahwa gejala tidak mengarah ke appendicitis dengan tingkat keyakinan ${(cf * 100).toFixed(1)}% (${cfLabel(cf)}). Tetap konsultasikan ke dokter jika nyeri berlanjut.`;
    } else {
      recommendation = "Tidak Dapat Disimpulkan";
      explanation = "Data gejala tidak cukup untuk menarik kesimpulan. Harap lengkapi semua pertanyaan.";
    }

    return res.json({
      success: true,
      input: inputSummary,
      result: {
        diagnosa: result.diagnosa,
        cf_diagnosa: result.cf_diagnosa,
        cf_label: cfLabel(result.cf_diagnosa),
        recommendation,
        explanation,
        intermediary: intermediarySummary,
      },
      reasoning: {
        cf_threshold: CF_THRESHOLD,
        totalRulesFired: result.firedRules.length,
        firedRules: result.firedRules.map((r) => ({
          id: r.id,
          group: r.group,
          description: r.description,
          cf_pakar: r.cf_pakar,
          cf_premise: r.cf_premise,
          cf_this_rule: r.cf_this_rule,
          cf_final: r.cf_final,
          conclusion: r.conclusion,
          conditionDetails: r.conditionDetails,
        })),
        trace: result.trace,
      },
    });
  } catch (err) {
    console.error("Engine error:", err);
    return res.status(500).json({
      success: false,
      error: "Terjadi kesalahan pada mesin inferensi",
      detail: err.message,
    });
  }
});

// =============================================
// GET /api/rules
// =============================================
router.get("/rules", (req, res) => {
  const rules = getRules();
  return res.json({
    success: true,
    total: rules.length,
    rules: rules.map((r) => ({
      id: r.id,
      group: r.group,
      description: r.description,
      cf_pakar: r.cf_pakar,
      conditions: r.conditions,
      conclusion: r.conclusion,
    })),
  });
});

// =============================================
// GET /api/questions
// =============================================
router.get("/questions", (req, res) => {
  return res.json({
    success: true,
    cf_info: {
      description: "Setiap jawaban disertai cf_user (0.0–1.0) yang menyatakan seberapa yakin Anda dengan jawaban tersebut.",
      scale: [
        { range: "0.0", meaning: "Tidak yakin sama sekali" },
        { range: "0.2", meaning: "Sedikit yakin" },
        { range: "0.4", meaning: "Cukup yakin" },
        { range: "0.6", meaning: "Yakin" },
        { range: "0.8", meaning: "Sangat yakin" },
        { range: "1.0", meaning: "Mutlak yakin" },
      ],
    },
    questions: [
      {
        id: "nyeri_di_bagian_perut",
        label: "Apakah ada nyeri yang berpindah dari pusar ke perut kanan bawah?",
        category: "Pola Nyeri",
        options: [
          { value: "berpindah_dari_pusar_ke_kanan_bawah", label: "Ya, nyeri berpindah dari pusar ke kanan bawah" },
          { value: "tidak", label: "Tidak ada perpindahan nyeri seperti itu" },
        ],
      },
      {
        id: "perut_kanan_bawah_sakit_saat_ditekan",
        label: "Apakah perut bagian kanan bawah terasa sakit saat ditekan?",
        category: "Pola Nyeri",
        dependsOn: { nyeri_di_bagian_perut: "tidak" },
        options: [
          { value: "iya", label: "Ya, sakit saat ditekan" },
          { value: "tidak", label: "Tidak sakit saat ditekan" },
        ],
      },
      {
        id: "saat_tekanan_sebelumnya_dilepas_lebih_sakit",
        label: "Apakah saat tekanan pada perut dilepas, rasa sakitnya bertambah (nyeri lepas / rebound tenderness)?",
        category: "Pola Nyeri",
        dependsOn: { perut_kanan_bawah_sakit_saat_ditekan: "iya" },
        options: [
          { value: "iya", label: "Ya, lebih sakit saat tekanan dilepas" },
          { value: "tidak", label: "Tidak, tidak lebih sakit" },
        ],
      },
      {
        id: "sering_berkeinginan_untuk_muntah",
        label: "Apakah sering merasakan dorongan/keinginan untuk muntah (mual)?",
        category: "Nausea",
        options: [
          { value: "iya", label: "Ya, sering mual" },
          { value: "tidak", label: "Tidak terlalu mual" },
        ],
      },
      {
        id: "perut_terasa_tidak_nyaman",
        label: "Apakah perut terasa tidak nyaman (kembung, penuh, tidak enak)?",
        category: "Nausea",
        dependsOn: { sering_berkeinginan_untuk_muntah: "tidak" },
        options: [
          { value: "iya", label: "Ya, perut terasa tidak nyaman" },
          { value: "tidak", label: "Tidak, perut terasa nyaman" },
        ],
      },
      {
        id: "muntah",
        label: "Apakah sudah mengalami muntah?",
        category: "Nausea",
        dependsOn: { sering_berkeinginan_untuk_muntah: "tidak", perut_terasa_tidak_nyaman: "iya" },
        options: [
          { value: "iya", label: "Ya, sudah muntah" },
          { value: "tidak", label: "Belum/tidak muntah" },
        ],
      },
      {
        id: "leukosit_tinggi",
        label: "Apakah hasil tes darah menunjukkan Leukosit > 10.000?",
        category: "Leukositosis",
        note: "Pilih 'belum_test' jika belum melakukan tes darah (cf_user akan otomatis diturunkan ke 0.3)",
        options: [
          { value: "iya", label: "Ya, Leukosit > 10.000" },
          { value: "tidak", label: "Tidak, Leukosit normal" },
          { value: "belum_test", label: "Belum melakukan tes darah" },
        ],
      },
      {
        id: "leukosit_shift_to_the_left",
        label: "Apakah hasil tes darah menunjukkan Leukosit shift to the left (peningkatan neutrofil)?",
        category: "Leukositosis",
        dependsOn: { leukosit_tinggi: ["tidak", "belum_test"] },
        options: [
          { value: "iya", label: "Ya, ada shift to the left" },
          { value: "tidak", label: "Tidak ada shift to the left" },
          { value: "belum_test", label: "Belum melakukan tes darah" },
        ],
      },
      {
        id: "suhu_tubuh_tinggi",
        label: "Apakah suhu tubuh tinggi / demam (≥ 38°C)?",
        category: "Demam",
        options: [
          { value: "iya", label: "Ya, suhu tinggi / demam" },
          { value: "tidak", label: "Tidak demam" },
        ],
      },
    ],
  });
});

// =============================================
// GET /api/health
// =============================================
router.get("/health", (req, res) => {
  res.json({
    success: true,
    status: "ok",
    timestamp: new Date().toISOString(),
    version: "2.0.0-cf",
  });
});

module.exports = router;