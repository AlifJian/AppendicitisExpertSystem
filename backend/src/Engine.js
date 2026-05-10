/**
 * Forward Reasoning Engine + Certainty Factor (CF)
 * ===================================================
 * Metode: Forward Chaining dengan CF kombinasi pakar-user
 *
 * Formula CF:
 *  1. CF kondisi tunggal    : CF_cond  = CF_user[fakta]
 *  2. CF multi-kondisi (AND): CF_premise = MIN(CF_cond1, CF_cond2, ...)
 *  3. CF rule fired         : CF_conclusion = CF_pakar * CF_premise
 *  4. CF kombinasi (OR, saat rule berbeda hasilkan fakta sama):
 *       CF_combined = CF_old + CF_new * (1 - CF_old)   [keduanya positif]
 *       CF_combined = CF_old + CF_new * (1 + CF_old)   [keduanya negatif]
 *       CF_combined = (CF_old + CF_new) / (1 - min(|CF_old|, |CF_new|)) [beda tanda]
 *  5. Skala: 0.0 – 1.0
 *     Threshold: CF >= 0.2 agar fakta turunan dianggap valid untuk chaining
 */

// =============================================
// KNOWLEDGE BASE — CF Pakar per Rule (0–1)
// =============================================
const RULES = [
  // ── Derivasi Pola Nyeri ─────────────────────────────────────
  {
    id: "R6",
    group: "Pola Nyeri",
    description: "Nyeri berpindah dari pusar ke kanan bawah → Pola Nyeri = khas_appendicitis",
    cf_pakar: 1.0,
    conditions: [
      { fact: "nyeri_di_bagian_perut", op: "eq", value: "berpindah_dari_pusar_ke_kanan_bawah" },
    ],
    conclusion: { fact: "Pola Nyeri", value: "khas_appendicitis" },
  },
  {
    id: "R7",
    group: "Pola Nyeri",
    description: "Tidak ada perpindahan nyeri + sakit ditekan + lebih sakit dilepas → khas_appendicitis",
    cf_pakar: 1.0,
    conditions: [
      { fact: "nyeri_di_bagian_perut", op: "eq", value: "tidak" },
      { fact: "perut_kanan_bawah_sakit_saat_ditekan", op: "eq", value: "iya" },
      { fact: "saat_tekanan_sebelumnya_dilepas_lebih_sakit", op: "eq", value: "iya" },
    ],
    conclusion: { fact: "Pola Nyeri", value: "khas_appendicitis" },
  },
  {
    id: "R8",
    group: "Pola Nyeri",
    description: "Tidak ada perpindahan nyeri + sakit ditekan + TIDAK lebih sakit dilepas → tidak_khas",
    cf_pakar: 0.8,
    conditions: [
      { fact: "nyeri_di_bagian_perut", op: "eq", value: "tidak" },
      { fact: "perut_kanan_bawah_sakit_saat_ditekan", op: "eq", value: "iya" },
      { fact: "saat_tekanan_sebelumnya_dilepas_lebih_sakit", op: "eq", value: "tidak" },
    ],
    conclusion: { fact: "Pola Nyeri", value: "tidak_khas_appendicitis" },
  },
  {
    id: "R9",
    group: "Pola Nyeri",
    description: "Tidak ada perpindahan nyeri + tidak sakit ditekan → tidak_khas",
    cf_pakar: 0.5,
    conditions: [
      { fact: "nyeri_di_bagian_perut", op: "eq", value: "tidak" },
      { fact: "perut_kanan_bawah_sakit_saat_ditekan", op: "eq", value: "tidak" },
    ],
    conclusion: { fact: "Pola Nyeri", value: "tidak_khas_appendicitis" },
  },

  // ── Derivasi Nausea ─────────────────────────────────────────
  {
    id: "R10",
    group: "Nausea",
    description: "Sering ingin muntah → Nausea = iya",
    cf_pakar: 1.0,
    conditions: [
      { fact: "sering_berkeinginan_untuk_muntah", op: "eq", value: "iya" },
    ],
    conclusion: { fact: "Nausea", value: "iya" },
  },
  {
    id: "R11",
    group: "Nausea",
    description: "Perut tidak nyaman + tidak sering ingin muntah + muntah → Nausea = iya",
    cf_pakar: 1.0,
    conditions: [
      { fact: "perut_terasa_tidak_nyaman", op: "eq", value: "iya" },
      { fact: "sering_berkeinginan_untuk_muntah", op: "eq", value: "tidak" },
      { fact: "muntah", op: "eq", value: "iya" },
    ],
    conclusion: { fact: "Nausea", value: "iya" },
  },
  {
    id: "R12",
    group: "Nausea",
    description: "Perut tidak nyaman + tidak sering ingin muntah + tidak muntah → Nausea = tidak",
    cf_pakar: 0.8,
    conditions: [
      { fact: "perut_terasa_tidak_nyaman", op: "eq", value: "iya" },
      { fact: "sering_berkeinginan_untuk_muntah", op: "eq", value: "tidak" },
      { fact: "muntah", op: "eq", value: "tidak" },
    ],
    conclusion: { fact: "Nausea", value: "tidak" },
  },
  {
    id: "R13",
    group: "Nausea",
    description: "Perut nyaman + tidak sering ingin muntah → Nausea = tidak",
    cf_pakar: 0.5,
    conditions: [
      { fact: "perut_terasa_tidak_nyaman", op: "eq", value: "tidak" },
      { fact: "sering_berkeinginan_untuk_muntah", op: "eq", value: "tidak" },
    ],
    conclusion: { fact: "Nausea", value: "tidak" },
  },

  // ── Derivasi Leukositosis ───────────────────────────────────
  {
    id: "R14",
    group: "Leukosit",
    description: "Leukosit > 10.000 → Leukositosis = iya",
    cf_pakar: 1.0,
    conditions: [
      { fact: "leukosit_tinggi", op: "eq", value: "iya" },
    ],
    conclusion: { fact: "Leukosit", value: "iya" },
  },
  {
    id: "R15",
    group: "Leukosit",
    description: "Leukosit normal + shift to the left → Leukositosis = iya",
    cf_pakar: 0.5,
    conditions: [
      { fact: "leukosit_tinggi", op: "eq", value: "tidak" },
      { fact: "leukosit_shift_to_the_left", op: "eq", value: "iya" },
    ],
    conclusion: { fact: "Leukosit", value: "iya" },
  },
  {
    id: "R16",
    group: "Leukosit",
    description: "Leukosit normal + tidak shift to the left → Leukositosis = tidak",
    cf_pakar: 0.3,
    conditions: [
      { fact: "leukosit_tinggi", op: "eq", value: "tidak" },
      { fact: "leukosit_shift_to_the_left", op: "eq", value: "tidak" },
    ],
    conclusion: { fact: "Leukosit", value: "tidak" },
  },

  // ── Derivasi Demam ──────────────────────────────────────────
  {
    id: "R17",
    group: "Demam",
    description: "Suhu tubuh tinggi → Demam = iya",
    cf_pakar: 1.0,
    conditions: [
      { fact: "suhu_tubuh_tinggi", op: "eq", value: "iya" },
    ],
    conclusion: { fact: "Demam", value: "iya" },
  },
  {
    id: "R18",
    group: "Demam",
    description: "Suhu tubuh tidak tinggi → Demam = tidak",
    cf_pakar: 1.0,
    conditions: [
      { fact: "suhu_tubuh_tinggi", op: "eq", value: "tidak" },
    ],
    conclusion: { fact: "Demam", value: "tidak" },
  },

  // ── Diagnosa Akhir ──────────────────────────────────────────
  {
    id: "R1",
    group: "Diagnosa",
    description: "Pola Nyeri khas + Nausea iya → appendicitis",
    cf_pakar: 1.0,
    conditions: [
      { fact: "Pola Nyeri", op: "eq", value: "khas_appendicitis" },
      { fact: "Nausea", op: "eq", value: "iya" },
    ],
    conclusion: { fact: "Diagnosa", value: "appendicitis" },
  },
  {
    id: "R2",
    group: "Diagnosa",
    description: "Pola Nyeri khas + Nausea tidak + Leukosit iya → appendicitis",
    cf_pakar: 0.8,
    conditions: [
      { fact: "Pola Nyeri", op: "eq", value: "khas_appendicitis" },
      { fact: "Nausea", op: "eq", value: "tidak" },
      { fact: "Leukosit", op: "eq", value: "iya" },
    ],
    conclusion: { fact: "Diagnosa", value: "appendicitis" },
  },
  {
    id: "R3",
    group: "Diagnosa",
    description: "Pola Nyeri khas + Nausea tidak + Leukosit tidak + Demam iya → appendicitis",
    cf_pakar: 0.5,
    conditions: [
      { fact: "Pola Nyeri", op: "eq", value: "khas_appendicitis" },
      { fact: "Nausea", op: "eq", value: "tidak" },
      { fact: "Leukosit", op: "eq", value: "tidak" },
      { fact: "Demam", op: "eq", value: "iya" },
    ],
    conclusion: { fact: "Diagnosa", value: "appendicitis" },
  },
  {
    id: "R4",
    group: "Diagnosa",
    description: "Pola Nyeri khas + Nausea tidak + Leukosit tidak + Demam tidak → bukan_appendicitis",
    cf_pakar: 0.5,
    conditions: [
      { fact: "Pola Nyeri", op: "eq", value: "khas_appendicitis" },
      { fact: "Nausea", op: "eq", value: "tidak" },
      { fact: "Leukosit", op: "eq", value: "tidak" },
      { fact: "Demam", op: "eq", value: "tidak" },
    ],
    conclusion: { fact: "Diagnosa", value: "bukan_appendicitis" },
  },
  {
    id: "R5",
    group: "Diagnosa",
    description: "Pola Nyeri tidak khas → bukan_appendicitis",
    cf_pakar: 0.4,
    conditions: [
      { fact: "Pola Nyeri", op: "eq", value: "tidak_khas_appendicitis" },
    ],
    conclusion: { fact: "Diagnosa", value: "bukan_appendicitis" },
  },
];

// CF minimum agar fakta turunan ikut serta dalam chaining berikutnya
const CF_THRESHOLD = 0.2;

// =============================================
// CF UTILITIES
// =============================================

/**
 * Kombinasikan dua nilai CF secara paralel
 *   +,+ : CF1 + CF2*(1 - CF1)
 *   -,- : CF1 + CF2*(1 + CF1)
 *   ±   : (CF1+CF2) / (1 - min(|CF1|, |CF2|))
 */
function combineCF(cf1, cf2) {
  if (cf1 >= 0 && cf2 >= 0) {
    return cf1 + cf2 * (1 - cf1);
  } else if (cf1 < 0 && cf2 < 0) {
    return cf1 + cf2 * (1 + cf1);
  } else {
    const denom = 1 - Math.min(Math.abs(cf1), Math.abs(cf2));
    if (denom === 0) return 0;
    return (cf1 + cf2) / denom;
  }
}

/** Bulatkan ke 4 desimal */
function round4(n) {
  return Math.round(n * 10000) / 10000;
}

// =============================================
// FORWARD CHAINING + CF ENGINE
// =============================================

/**
 * Evaluasi satu kondisi terhadap working memory.
 * Kembalikan { met: boolean, cf: number }
 * - met hanya true jika nilai cocok DAN CF >= threshold
 */
function evaluateCondition(cond, wm) {
  const entry = wm[cond.fact];
  if (!entry) return { met: false, cf: 0 };

  let valueMatch = false;
  switch (cond.op) {
    case "eq":  valueMatch = entry.value === cond.value; break;
    case "neq": valueMatch = entry.value !== cond.value; break;
    case "gt":  valueMatch = Number(entry.value) > Number(cond.value); break;
    case "lt":  valueMatch = Number(entry.value) < Number(cond.value); break;
    default:    valueMatch = false;
  }

  if (!valueMatch) return { met: false, cf: 0 };
  if (entry.cf < CF_THRESHOLD) return { met: false, cf: entry.cf }; // nilai cocok tapi CF terlalu rendah

  return { met: true, cf: entry.cf };
}

/**
 * Snapshot working memory untuk logging
 */
function snapshotWM(wm) {
  const snap = {};
  for (const [k, v] of Object.entries(wm)) {
    snap[k] = { value: v.value, cf: round4(v.cf), source: v.source };
  }
  return snap;
}

/**
 * Ekstrak { value, cf } dari WM entry
 */
function wmFact(wm, name) {
  const e = wm[name];
  if (!e) return null;
  return { value: e.value, cf: round4(e.cf) };
}

/**
 * Jalankan Forward Chaining dengan perhitungan CF
 *
 * @param {Object} inputFacts
 *   Format: { factName: { value: string, cf_user: number } }
 *   Contoh:
 *     {
 *       nyeri_di_bagian_perut: { value: 'berpindah_dari_pusar_ke_kanan_bawah', cf_user: 0.8 },
 *       suhu_tubuh_tinggi:     { value: 'iya', cf_user: 1.0 }
 *     }
 *
 * @returns {Object} hasil lengkap beserta CF di setiap langkah
 */
function forwardChain(inputFacts) {
  // ── Init working memory dari input user ──────────────────────
  const wm = {};
  for (const [name, data] of Object.entries(inputFacts)) {
    const cfUser = Math.max(0, Math.min(1, Number(data.cf_user ?? 1)));
    wm[name] = {
      value: data.value,
      cf: cfUser,
      source: "input",
      ruleIds: [],
    };
  }

  const firedRules = [];
  const trace = [];
  let changed = true;
  let iteration = 0;

  trace.push({
    step: 0,
    type: "init",
    message: "Inisialisasi Working Memory dari input user",
    workingMemory: snapshotWM(wm),
  });

  // ── Main loop ────────────────────────────────────────────────
  while (changed) {
    changed = false;
    iteration++;

    for (const rule of RULES) {
      // Evaluasi kondisi
      const condResults = rule.conditions.map((c) => evaluateCondition(c, wm));
      const allMet = condResults.every((r) => r.met);
      if (!allMet) continue;

      // CF premise = MIN dari CF semua kondisi yang terpenuhi (semantik AND)
      const cf_premise = Math.min(...condResults.map((r) => r.cf));

      // CF hasil rule ini = CF_pakar × CF_premise
      const cf_this_rule = round4(rule.cf_pakar * cf_premise);

      const existing = wm[rule.conclusion.fact];

      let cf_new;
      let alreadyFiredId = firedRules.find(
        (f) => f.id === rule.id && f.conclusion.value === rule.conclusion.value
      );
      if (alreadyFiredId) continue; // sudah dijalankan dengan nilai yang sama

      if (!existing) {
        // Fakta baru
        cf_new = cf_this_rule;
      } else if (existing.value !== rule.conclusion.value) {
        // Fakta sama tapi nilai berbeda → konflik, skip rule ini
        trace.push({
          step: trace.length,
          type: "rule_conflict",
          ruleId: rule.id,
          message: `Konflik: fakta '${rule.conclusion.fact}' sudah bernilai '${existing.value}', rule ingin set '${rule.conclusion.value}'. Rule dilewati.`,
          iteration,
        });
        continue;
      } else {
        // Fakta sama, nilai sama → kombinasikan CF (formula OR paralel)
        const cf_combined = round4(combineCF(existing.cf, cf_this_rule));
        if (Math.abs(cf_combined - existing.cf) < 0.0001) continue; // tidak berubah signifikan
        cf_new = cf_combined;
      }

      // Perbarui working memory
      wm[rule.conclusion.fact] = {
        value: rule.conclusion.value,
        cf: cf_new,
        source: "derived",
        ruleIds: [...(existing?.ruleIds ?? []), rule.id],
      };

      const firedEntry = {
        id: rule.id,
        group: rule.group,
        description: rule.description,
        cf_pakar: rule.cf_pakar,
        cf_premise: round4(cf_premise),
        cf_this_rule: round4(rule.cf_pakar * cf_premise),
        cf_final: cf_new,
        conclusion: rule.conclusion,
        conditionDetails: rule.conditions.map((c, i) => ({
          fact: c.fact,
          op: c.op,
          expected: c.value,
          actual: wm[c.fact]?.value ?? null,
          cf_fact: round4(condResults[i].cf),
          met: condResults[i].met,
        })),
      };
      firedRules.push(firedEntry);
      changed = true;

      trace.push({
        step: trace.length,
        type: "rule_fired",
        ruleId: rule.id,
        group: rule.group,
        description: rule.description,
        cf_pakar: rule.cf_pakar,
        cf_premise: round4(cf_premise),
        cf_this_rule: round4(rule.cf_pakar * cf_premise),
        cf_final: cf_new,
        conclusion: rule.conclusion,
        conditionDetails: firedEntry.conditionDetails,
        iteration,
      });
    }
  }

  const diagnosaEntry = wm["Diagnosa"];

  trace.push({
    step: trace.length,
    type: "done",
    message: `Reasoning selesai dalam ${iteration} iterasi, ${firedRules.length} rule diaktifkan`,
    totalRulesFired: firedRules.length,
    workingMemory: snapshotWM(wm),
  });

  return {
    workingMemory: snapshotWM(wm),
    firedRules,
    trace,
    diagnosa: diagnosaEntry?.value ?? null,
    cf_diagnosa: diagnosaEntry ? round4(diagnosaEntry.cf) : 0,
    intermediary: {
      polaNyeri: wmFact(wm, "Pola Nyeri"),
      nausea: wmFact(wm, "Nausea"),
      leukosit: wmFact(wm, "Leukosit"),
      demam: wmFact(wm, "Demam"),
    },
  };
}

function getRules() {
  return RULES;
}

module.exports = { forwardChain, getRules, combineCF, CF_THRESHOLD };