import React, { useState, useEffect } from "react";

export default function DiagnosisForm() {
  const [questions, setQuestions] = useState([]);
  const [cfScale, setCfScale] = useState([]);
  const [cfDescription, setCfDescription] = useState("");

  // Format state: { "question_id": { value: "...", cf_user: 1.0 } }
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // Fetch Questions
  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const res = await fetch("http://localhost:3000/api/questions");
        const data = await res.json();

        if (data.success) {
          console.log(data);
          setQuestions(data.questions);
          setCfScale(data.cf_info.scale);
          setCfDescription(data.cf_info.description);
        } else {
          setError("Gagal memuat pertanyaan.");
        }
      } catch (err) {
        setError("Koneksi ke server gagal.");
      } finally {
        setLoading(false);
      }
    };

    fetchQuestions();
  }, []);

  // Handler untuk perubahan pilihan jawaban
  // Handler untuk perubahan pilihan jawaban
  const handleOptionChange = (questionId, value) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        value: value,
        // Gunakan ?? (nullish coalescing) dan biarkan sebagai string "1.0"
        cf_user: prev[questionId]?.cf_user ?? "1.0",
      },
    }));
  };

  // Handler untuk perubahan nilai Certainty Factor (CF)
  const handleCfChange = (questionId, cfValue) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        cf_user: cfValue, // Jangan pakai parseFloat di sini, biarkan string ("0.0", "1.0")
      },
    }));
  };

  // Logika untuk menentukan apakah pertanyaan harus ditampilkan berdasarkan dependsOn
  const isVisible = (question) => {
    if (!question.dependsOn) return true;

    // Cek semua kondisi dependsOn
    return Object.entries(question.dependsOn).every(([depId, depValue]) => {
      return answers[depId]?.value === depValue;
    });
  };

  // Handler Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setResult(null);

    // Filter answers: hanya kirim jawaban dari pertanyaan yang 'visible' (tampil di UI)
    // Ini mencegah pengiriman data sampah/lama jika user mengubah jawaban parent-nya
    // Filter answers dan ubah cf_user menjadi angka untuk backend
    const facts = {};
    questions.forEach((q) => {
      if (answers[q.id]?.value) {
        facts[q.id] = {
          value: answers[q.id].value,
          cf_user: parseFloat(answers[q.id].cf_user), // Ubah ke angka (0.0, 1.0) DI SINI
        };
      }
    });

    try {
      const res = await fetch("http://localhost:3000/api/diagnose", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ facts }),
      });

      const data = await res.json();

      // Handle jika backend menolak karena field wajib tidak ditemukan
      if (!res.ok) {
        throw new Error(data.message || JSON.stringify(data));
      }

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading)
    return <div className="p-4 text-center">Memuat pertanyaan...</div>;

  return (
    <div className="max-w-3xl mx-auto p-6 bg-white rounded-lg shadow-md mt-10">
      <h1 className="text-2xl font-bold mb-4 border-b pb-2">
        Sistem Diagnosis
      </h1>

      {cfDescription && (
        <div className="bg-blue-50 p-4 rounded text-blue-800 mb-6 text-sm">
          <strong>Informasi:</strong> {cfDescription}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {questions.map((q) => {
          //   if (!isVisible(q)) return null;

          const currentAnswer = answers[q.id] || {};

          return (
            <div
              key={q.id}
              className="p-4 border border-gray-200 rounded-lg bg-gray-50"
            >
              <p className="font-semibold text-gray-800 mb-3">{q.label}</p>

              <div className="space-y-2 mb-4">
                {q.options.map((opt) => (
                  <label
                    key={opt.value}
                    className="flex items-center space-x-3 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name={`question_${q.id}`}
                      value={opt.value}
                      checked={currentAnswer.value === opt.value}
                      onChange={() => handleOptionChange(q.id, opt.value)}
                      className="form-radio h-4 w-4 text-blue-600"
                      required
                    />
                    <span className="text-gray-700">{opt.label}</span>
                  </label>
                ))}
              </div>

              {/* Tampilkan Pilihan CF hanya jika pengguna sudah memilih jawaban */}
              {/* Tampilkan Pilihan CF hanya jika pengguna sudah memilih jawaban */}
              {currentAnswer.value && (
                <div className="mt-3 pt-3 border-t border-gray-200 flex items-center gap-3">
                  <label className="text-sm text-gray-600 font-medium">
                    Seberapa yakin Anda?
                  </label>
                  <select
                    value={currentAnswer.cf_user ?? "1.0"} // Ganti || menjadi ??
                    onChange={(e) => handleCfChange(q.id, e.target.value)}
                    className="border border-gray-300 rounded p-1 text-sm bg-white focus:ring-blue-500 focus:border-blue-500"
                  >
                    {cfScale.map((scale) => (
                      <option key={scale.range} value={scale.range}>
                        {scale.meaning} ({scale.range})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          );
        })}

        {error && (
          <div className="p-4 bg-red-100 text-red-700 rounded-md">
            <strong>Terjadi Kesalahan:</strong> <br />
            <span className="whitespace-pre-wrap">{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={`w-full py-2 px-4 rounded text-white font-semibold transition-colors ${
            submitting
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-blue-600 hover:bg-blue-700"
          }`}
        >
          {submitting ? "Menganalisis..." : "Kirim Diagnosis"}
        </button>
      </form>

      {/* Tampilkan Hasil Response API */}
      {result && (
        <div className="mt-8 p-6 bg-green-50 border border-green-200 rounded-lg">
          <h2 className="text-xl font-bold text-green-800 mb-2">
            Hasil Diagnosis
          </h2>
          <pre className="text-sm bg-white p-4 rounded overflow-auto border border-green-100">
            {!result.result.diagnosa ? "Skor CF Terlalu Rendah" : result.result.diagnosa} 
            <br></br>Skor: {result.result.cf_diagnosa} ({result.result.cf_label})
          </pre>
          <h2 className="text-xl font-bold text-green-800 mb-2">
            Penjelasan
          </h2>
          <pre className="text-sm bg-white p-4 rounded overflow-auto border border-green-100">
            {result.result.explanation}
          </pre>
        </div>
      )}
    </div>
  );
}
