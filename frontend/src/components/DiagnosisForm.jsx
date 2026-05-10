import React, { useState, useEffect } from "react";
import {
  ChevronRight,
  CheckCircle2,
  Loader2,
  Stethoscope,
  ArrowRight,
  Activity,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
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

  // LOADING SCREEN
  if (loading) {
    return (
      <div
        style={{
          backgroundColor: bgMain,
          fontFamily: "'Poppins', sans-serif",
        }}
        className="min-h-screen flex items-center justify-center"
      >
        <div className="flex flex-col items-center gap-5">
          <div
            className="p-5 rounded-3xl shadow-2xl"
            style={{
              background: `linear-gradient(135deg, ${primaryDark} 0%, #3D5A99 100%)`,
            }}
          >
            <Loader2 className="w-10 h-10 animate-spin text-white" />
          </div>

          <div className="text-center">
            <p
              className="font-bold text-lg"
              style={{ color: primaryDark }}
            >
              Memuat Sistem Pakar...
            </p>

            <p className="text-gray-500 text-sm mt-1">
              Mohon tunggu sebentar
            </p>
          </div>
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
        className="min-h-screen flex items-center justify-center p-6 overflow-hidden relative"
      >
        <link
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap"
          rel="stylesheet"
        />

        {/* BACKGROUND BLUR */}
        <div className="absolute top-0 right-0 w-72 h-72 bg-[#263B6A]/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-[#263B6A]/10 rounded-full blur-3xl"></div>

        <div className="max-w-xl w-full text-center space-y-8 relative z-10 animate-in fade-in zoom-in duration-700">
          {/* ICON */}
          <div
            className="inline-flex p-5 rounded-[2rem] shadow-2xl"
            style={{
              background: `linear-gradient(135deg, ${primaryDark} 0%, #3D5A99 100%)`,
            }}
          >
            <Activity className="w-12 h-12 text-white" />
          </div>

          {/* TITLE */}
          <div className="space-y-4">
            <div className="flex justify-center gap-2 text-xs text-gray-500 font-medium">
              <span>Forward Chaining</span>
              <span>•</span>
              <span>Certainty Factor</span>
            </div>

            <h1
              style={{ color: primaryDark }}
              className="text-4xl md:text-5xl font-bold tracking-tight leading-tight"
            >
              Sistem Pakar
              <br />
              Deteksi Dini Appendiks
            </h1>

            <p className="text-gray-500 text-base leading-relaxed max-w-md mx-auto">
              Analisis gejala radang usus buntu secara cepat,
              modern, dan interaktif berbasis metode sistem pakar.
            </p>
          </div>

          {/* FEATURE BOX */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white rounded-2xl p-4 shadow-lg border border-white/60">
              <ShieldCheck
                className="w-6 h-6 mx-auto mb-2"
                style={{ color: primaryDark }}
              />

              <p
                className="text-sm font-semibold"
                style={{ color: primaryDark }}
              >
                Akurat
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-lg border border-white/60">
              <Sparkles
                className="w-6 h-6 mx-auto mb-2"
                style={{ color: primaryDark }}
              />

              <p
                className="text-sm font-semibold"
                style={{ color: primaryDark }}
              >
                Modern
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-lg border border-white/60">
              <Stethoscope
                className="w-6 h-6 mx-auto mb-2"
                style={{ color: primaryDark }}
              />

              <p
                className="text-sm font-semibold"
                style={{ color: primaryDark }}
              >
                Medis
              </p>
            </div>
          </div>

          {/* BUTTON */}
          <button
            onClick={() => setShowIntro(false)}
            className="group px-9 py-4 rounded-2xl text-white font-semibold text-lg shadow-2xl hover:shadow-[0_15px_40px_rgba(38,59,106,0.4)] transition-all flex items-center gap-2 mx-auto hover:scale-[1.04] active:scale-[0.98]"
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
      className="min-h-screen pb-16"
    >
      <link
        href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap"
        rel="stylesheet"
      />

      {/* HEADER */}
      <div
        className="w-full pt-8 pb-14 px-6 rounded-b-[2.5rem] shadow-2xl relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${primaryDark} 0%, #3D5A99 100%)`,
        }}
      >
        {/* DECORATION */}
        <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>

        <div className="max-w-3xl mx-auto relative z-10">
          <div className="flex items-center gap-4 mb-6">
            <div className="bg-white/10 p-4 rounded-3xl border border-white/20 backdrop-blur-md">
              <Stethoscope className="text-white w-7 h-7" />
            </div>

            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-white leading-none">
                Sistem Pakar Apendiks
              </h1>

              <p className="text-white/70 text-xs md:text-sm font-medium mt-2 uppercase tracking-wider">
                Forward Reasoning • Certainty Factor • Kelompok 6
              </p>
            </div>
          </div>

          {/* INFO CARD */}
          <div className="bg-white/10 border border-white/10 backdrop-blur-md rounded-3xl p-5 shadow-xl">
            <p className="text-white/90 text-sm leading-relaxed">
              Sistem ini membantu memberikan{" "}
              <span className="font-bold text-white">
                indikasi awal
              </span>{" "}
              berdasarkan gejala yang dipilih pengguna dan tidak
              menggantikan diagnosis dokter profesional.
            </p>
          </div>
        </div>
      </div>

      {/* CONTENT */}
      <div className="max-w-2xl mx-auto px-5 -mt-6 relative z-20">
        {/* PROGRESS */}
        <div className="bg-white p-5 rounded-3xl shadow-xl border border-white/80 mb-7">
          <div className="flex items-center justify-between mb-3">
            <span
              className="text-xs font-bold uppercase tracking-widest"
              style={{ color: primaryDark }}
            >
              Progress Pemeriksaan
            </span>

            <span
              className="text-xs font-bold"
              style={{ color: primaryDark }}
            >
              {answeredCount}/{questions.length}
            </span>
          </div>

          <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${progressPercent}%`,
                background: `linear-gradient(90deg, ${primaryDark} 0%, #4F6FB3 100%)`,
                boxShadow: "0 0 12px rgba(38,59,106,0.4)",
              }}
            />
          </div>

          <p className="text-xs text-gray-500 mt-3">
            {progressPercent}% pertanyaan telah dijawab
          </p>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-5 bg-red-50 border border-red-100 text-red-600 p-5 rounded-3xl text-sm font-medium shadow-md">
            {error}
          </div>
        )}

        {/* FORM */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {questions.map((q) => {
            const currentAnswer = answers[q.id] || {};
            const isAnswered = !!currentAnswer.value;

            return (
              <div
                key={q.id}
                className={`bg-white rounded-3xl p-6 shadow-lg border transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 ${
                  isAnswered
                    ? "border-[#263B6A]/30"
                    : "border-white/80"
                }`}
              >
                {/* QUESTION */}
                <div className="flex gap-3 mb-5 items-start">
                  {isAnswered && (
                    <div className="mt-1 bg-green-500 rounded-full p-1 text-white flex-shrink-0 shadow-md">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  )}

                  <h3
                    className="font-semibold text-lg leading-snug"
                    style={{ color: primaryDark }}
                  >
                    {q.label}
                  </h3>
                </div>

                {/* OPTIONS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {q.options.map((opt) => {
                    const isSelected =
                      currentAnswer.value === opt.value;

                    return (
                      <label
                        key={opt.value}
                        className={`flex items-center p-4 rounded-2xl cursor-pointer border transition-all duration-300 ${
                          isSelected
                            ? "border-[#263B6A] bg-[#FFFAF0] shadow-md scale-[1.01]"
                            : "border-gray-100 bg-white hover:border-gray-200 hover:shadow-md"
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
                          className={`w-5 h-5 rounded-full border mr-4 flex items-center justify-center transition-all ${
                            isSelected
                              ? "bg-[#263B6A] border-[#263B6A]"
                              : "border-gray-300 bg-white"
                          }`}
                        >
                          {isSelected && (
                            <div className="w-2 h-2 bg-white rounded-full" />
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

                {/* CF */}
                {isAnswered && (
                  <div className="mt-5 pt-4 border-t border-dashed border-gray-200 flex items-center justify-between gap-3">
                    <span
                      className="text-[10px] font-bold uppercase tracking-widest"
                      style={{ color: primaryDark }}
                    >
                      Tingkat Keyakinan
                    </span>

                    <select
                      value={currentAnswer.cf_user ?? "1.0"}
                      onChange={(e) =>
                        handleCfChange(q.id, e.target.value)
                      }
                      className="text-xs px-4 py-2 border border-gray-200 rounded-2xl bg-gray-50 font-semibold text-gray-700 focus:outline-none shadow-sm"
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

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={submitting || answeredCount === 0}
            className="w-full py-5 rounded-3xl text-white font-bold text-base shadow-2xl transition-all flex items-center justify-center gap-3 mt-6 hover:scale-[1.02] active:scale-[0.98]"
            style={{
              background:
                submitting || answeredCount === 0
                  ? "#CBD5E1"
                  : `linear-gradient(135deg, ${primaryDark} 0%, #3D5A99 100%)`,
            }}
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Menganalisis...
              </>
            ) : (
              <>
                Analisis Sekarang
                <ChevronRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>

        {/* RESULT */}
        {result && (
          <div
            id="result-section"
            className="mt-12 bg-white border border-white/80 rounded-[2rem] shadow-2xl overflow-hidden animate-in slide-in-from-bottom-8 duration-700"
          >
            {/* RESULT HEADER */}
            <div
              className="p-6 text-white relative overflow-hidden"
              style={{
                background: `linear-gradient(135deg, ${primaryDark} 0%, #3D5A99 100%)`,
              }}
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl"></div>

              <div className="relative z-10 flex items-center gap-4">
                <div className="bg-white/10 p-4 rounded-3xl backdrop-blur-md">
                  <Stethoscope className="w-8 h-8 text-white" />
                </div>

                <div>
                  <p className="text-xs uppercase tracking-widest text-white/70">
                    Diagnosa Utama
                  </p>

                  <h2 className="text-2xl font-bold mt-1">
                    {result.result.diagnosa ||
                      "Gejala Tidak Spesifik"}
                  </h2>
                </div>
              </div>
            </div>

            {/* RESULT CONTENT */}
            <div className="p-7">
              {/* STATUS */}
              <div className="flex items-start gap-4 bg-[#FFFAF0] border border-[#263B6A]/10 rounded-3xl p-5 mb-6">
                <div className="bg-[#263B6A] text-white p-3 rounded-2xl shadow-lg">
                  <AlertTriangle className="w-5 h-5" />
                </div>

                <div>
                  <h3
                    className="font-bold text-base mb-2"
                    style={{ color: primaryDark }}
                  >
                    Penjelasan & Rekomendasi
                  </h3>

                  <p className="text-sm text-gray-600 leading-relaxed">
                    {result.result.explanation}
                  </p>
                </div>
              </div>

              {/* RECOMMENDATION BOX */}
              <div className="bg-blue-50 border border-blue-100 rounded-3xl p-5">
                <p className="text-sm text-blue-900 leading-relaxed">
                  Jika gejala semakin berat atau berlangsung terus
                  menerus, segera lakukan pemeriksaan langsung ke
                  dokter atau fasilitas kesehatan terdekat.
                </p>
              </div>

              {/* RESET BUTTON */}
              <button
                onClick={() => {
                  setShowIntro(true);
                  setAnswers({});
                  setResult(null);
                  window.scrollTo(0, 0);
                }}
                className="w-full mt-7 py-4 rounded-3xl text-white font-semibold shadow-2xl transition-all hover:scale-[1.03] active:scale-[0.98]"
                style={{
                  background: `linear-gradient(135deg, ${primaryDark} 0%, #3D5A99 100%)`,
                }}
              >
                Mulai Ulang Pemeriksaan
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}