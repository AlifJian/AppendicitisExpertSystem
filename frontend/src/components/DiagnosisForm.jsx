import React, { useState, useEffect } from "react";
import {
  ChevronRight,
  CheckCircle2,
  Loader2,
  Stethoscope,
  ArrowRight,
  Activity,
} from "lucide-react";

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [questions, setQuestions] = useState([]);
  const [cfScale, setCfScale] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // WARNA UTAMA
  const bgMain = "#FFFAF0";
  const primaryDark = "#263B6A";

  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const res = await fetch("http://localhost:3000/api/questions");
        const data = await res.json();

        if (data.success) {
          setQuestions(data.questions);
          setCfScale(data.cf_info.scale);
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

  const handleOptionChange = (questionId, value) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        ...prev,
        value: value,
        cf_user: prev[questionId]?.cf_user ?? "1.0",
      },
    }));
  };

  const handleCfChange = (questionId, cfValue) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        cf_user: cfValue,
      },
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSubmitting(true);
    setError(null);
    setResult(null);

    const facts = {};

    questions.forEach((q) => {
      if (answers[q.id]?.value) {
        facts[q.id] = {
          value: answers[q.id].value,
          cf_user: parseFloat(answers[q.id].cf_user),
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

      if (!res.ok) {
        throw new Error(data.message || "Terjadi kesalahan.");
      }

      setResult(data);

      setTimeout(() => {
        document
          .getElementById("result-section")
          ?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const answeredCount = questions.filter(
    (q) => answers[q.id]?.value
  ).length;

  const progressPercent =
    Math.round((answeredCount / questions.length) * 100) || 0;

  // LOADING
  if (loading) {
    return (
      <div
        style={{ backgroundColor: bgMain }}
        className="min-h-screen flex items-center justify-center"
      >
        <div className="flex flex-col items-center gap-4">
          <Loader2
            className="w-10 h-10 animate-spin"
            style={{ color: primaryDark }}
          />

          <p
            className="font-medium"
            style={{ color: primaryDark }}
          >
            Memuat pertanyaan...
          </p>
        </div>
      </div>
    );
  }

  // INTRO PAGE
  if (showIntro) {
    return (
      <div
        style={{
          backgroundColor: bgMain,
          fontFamily: "'Poppins', sans-serif",
        }}
        className="min-h-screen flex items-center justify-center p-6"
      >
        <link
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap"
          rel="stylesheet"
        />

        <div className="max-w-xl w-full text-center space-y-6 animate-in fade-in zoom-in duration-500">
          <div
            className="inline-flex p-4 rounded-3xl shadow-xl"
            style={{
              background: `linear-gradient(135deg, ${primaryDark} 0%, #3D5A99 100%)`,
            }}
          >
            <Activity className="w-10 h-10 text-white" />
          </div>

          <div className="space-y-3">
            <h1
              style={{ color: primaryDark }}
              className="text-3xl md:text-4xl font-bold tracking-tight"
            >
              Sistem Pakar Deteksi Dini Appendiks
            </h1>

            <p className="text-base text-gray-500 font-medium max-w-md mx-auto leading-relaxed">
              Deteksi gejala radang usus buntu dengan cepat dan
              akurat sesuai standar pakar medis.
            </p>
          </div>

          <button
            onClick={() => setShowIntro(false)}
            className="group px-8 py-4 rounded-2xl text-white font-semibold text-lg shadow-xl hover:shadow-2xl transition-all flex items-center gap-2 mx-auto hover:scale-[1.03] active:scale-[0.98]"
            style={{
              background: `linear-gradient(135deg, ${primaryDark} 0%, #3D5A99 100%)`,
            }}
          >
            Mulai Sekarang

            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        backgroundColor: bgMain,
        fontFamily: "'Poppins', sans-serif",
      }}
      className="min-h-screen pb-12"
    >
      <link
        href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap"
        rel="stylesheet"
      />

      {/* HEADER */}
      <div
        style={{
          background: `linear-gradient(135deg, ${primaryDark} 0%, #3D5A99 100%)`,
        }}
        className="w-full pt-8 pb-10 px-6 rounded-b-[2rem] shadow-xl relative"
      >
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-4 mb-5">
            <div className="bg-white/10 p-3 rounded-2xl border border-white/20 backdrop-blur-sm">
              <Stethoscope className="text-white w-6 h-6" />
            </div>

            <div>
              <h1 className="text-xl md:text-2xl font-bold text-white leading-none">
                Sistem Pakar Apendiks
              </h1>

              <p className="text-white/70 text-[10px] md:text-xs font-medium mt-1 uppercase tracking-wider">
                Metode Forward Reasoning — Kelompok 6 Unsri
              </p>
            </div>
          </div>

          <div className="bg-white/10 border border-white/10 backdrop-blur-md rounded-2xl p-4">
            <p className="text-white/90 text-xs md:text-sm leading-relaxed">
              Sistem ini memberikan{" "}
              <span className="font-semibold">
                indikasi awal
              </span>{" "}
              gejala dan tidak menggantikan diagnosis dokter
              profesional.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-5 -mt-4 relative z-10">
        {/* PROGRESS */}
        <div className="bg-white p-4 rounded-2xl shadow-lg border border-gray-100 mb-6 flex items-center justify-between">
          <span
            className="text-[10px] font-bold uppercase tracking-widest ml-1"
            style={{ color: primaryDark }}
          >
            Progres: {progressPercent}%
          </span>

          <div className="flex-1 mx-4 h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full transition-all duration-700 ease-out rounded-full"
              style={{
                width: `${progressPercent}%`,
                background: primaryDark,
              }}
            />
          </div>

          <span
            className="text-[10px] font-bold mr-1"
            style={{ color: primaryDark }}
          >
            {answeredCount}/{questions.length}
          </span>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-4 bg-red-50 border border-red-100 text-red-600 p-4 rounded-2xl text-sm font-medium">
            {error}
          </div>
        )}

        {/* FORM */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {questions.map((q) => {
            const currentAnswer = answers[q.id] || {};
            const isAnswered = !!currentAnswer.value;

            return (
              <div
                key={q.id}
                className={`bg-white rounded-2xl p-5 shadow-md border transition-all duration-300 hover:shadow-lg ${
                  isAnswered
                    ? "border-[#263B6A]/30"
                    : "border-gray-100"
                }`}
              >
                <div className="flex gap-3 mb-4 items-start">
                  {isAnswered && (
                    <div className="mt-1 bg-green-500 rounded-full p-0.5 text-white flex-shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </div>
                  )}

                  <h3
                    className="font-semibold text-base leading-tight"
                    style={{ color: primaryDark }}
                  >
                    {q.label}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt) => {
                    const isSelected =
                      currentAnswer.value === opt.value;

                    return (
                      <label
                        key={opt.value}
                        className={`flex items-center p-3 rounded-xl cursor-pointer border transition-all ${
                          isSelected
                            ? "border-[#263B6A] bg-[#FFFAF0]"
                            : "border-gray-100 bg-gray-50/40 hover:border-gray-200"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question_${q.id}`}
                          value={opt.value}
                          checked={isSelected}
                          onChange={() =>
                            handleOptionChange(q.id, opt.value)
                          }
                          className="sr-only"
                          required
                        />

                        <div
                          className={`w-4 h-4 rounded-full border mr-3 flex items-center justify-center ${
                            isSelected
                              ? "bg-[#263B6A] border-[#263B6A]"
                              : "border-gray-300 bg-white"
                          }`}
                        >
                          {isSelected && (
                            <div className="w-1.5 h-1.5 bg-white rounded-full" />
                          )}
                        </div>

                        <span
                          className={`text-sm font-medium ${
                            isSelected
                              ? "text-[#263B6A]"
                              : "text-gray-600"
                          }`}
                        >
                          {opt.label}
                        </span>
                      </label>
                    );
                  })}
                </div>

                {isAnswered && (
                  <div className="mt-4 pt-3 border-t border-dashed border-gray-100 flex items-center justify-between gap-3">
                    <span
                      className="text-[9px] font-bold uppercase tracking-widest"
                      style={{ color: primaryDark }}
                    >
                      Tingkat Keyakinan
                    </span>

                    <select
                      value={currentAnswer.cf_user ?? "1.0"}
                      onChange={(e) =>
                        handleCfChange(q.id, e.target.value)
                      }
                      className="text-[11px] px-3 py-2 border border-gray-200 rounded-xl bg-gray-50 font-semibold text-gray-700 focus:outline-none"
                    >
                      {cfScale.map((scale) => (
                        <option
                          key={scale.range}
                          value={scale.range}
                        >
                          {scale.meaning}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            );
          })}

          {/* BUTTON SUBMIT */}
          <button
            type="submit"
            disabled={submitting || answeredCount === 0}
            className="w-full py-4 rounded-2xl text-white font-bold text-sm shadow-xl transition-all flex items-center justify-center gap-2 mt-4 hover:scale-[1.01] active:scale-[0.98]"
            style={{
              background:
                submitting || answeredCount === 0
                  ? "#cbd5e1"
                  : `linear-gradient(135deg, ${primaryDark} 0%, #3D5A99 100%)`,
            }}
          >
            {submitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              "Analisis Sekarang"
            )}

            {!submitting && (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
        </form>

        {/* RESULT */}
        {result && (
          <div
            id="result-section"
            className="mt-10 bg-white border border-[#263B6A]/10 rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-8"
          >
            <div
              className="p-5 text-white text-center"
              style={{
                background: `linear-gradient(135deg, ${primaryDark} 0%, #3D5A99 100%)`,
              }}
            >
              <h2 className="text-lg font-bold uppercase tracking-wide">
                Hasil Diagnosis
              </h2>
            </div>

            <div className="p-6">
              <div
                className="p-5 rounded-2xl border mb-5"
                style={{
                  backgroundColor: bgMain,
                  borderColor: "#E5E7EB",
                }}
              >
                <span
                  className="text-[9px] font-bold uppercase mb-1 block"
                  style={{ color: primaryDark }}
                >
                  Diagnosa
                </span>

                <p
                  className="font-bold text-lg"
                  style={{ color: primaryDark }}
                >
                  {result.result.diagnosa ||
                    "Gejala Tidak Spesifik"}
                </p>
              </div>

              <div className="space-y-2">
                <h3
                  className="font-bold text-xs"
                  style={{ color: primaryDark }}
                >
                  Penjelasan & Rekomendasi:
                </h3>

                <p
                  className="text-sm leading-relaxed p-4 rounded-2xl italic"
                  style={{
                    backgroundColor: "#FFFAF0",
                    color: "#4B5563",
                  }}
                >
                  "{result.result.explanation}"
                </p>
              </div>

              {/* BUTTON RESET */}
              <button
                onClick={() => {
                  setShowIntro(true);
                  setAnswers({});
                  setResult(null);
                  window.scrollTo(0, 0);
                }}
                className="w-full mt-6 py-3 rounded-2xl text-white font-semibold shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98]"
                style={{
                  background: `linear-gradient(135deg, ${primaryDark} 0%, #3D5A99 100%)`,
                }}
              >
                Mulai Ulang
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}