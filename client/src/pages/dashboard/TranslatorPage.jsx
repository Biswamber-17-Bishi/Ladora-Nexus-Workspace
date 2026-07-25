import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import translatorService from "../../services/translatorService";

export default function TranslatorPage() {
  const [text, setText] = useState("");
  const [translatedText, setTranslatedText] = useState("");

  const [sourceLanguage, setSourceLanguage] = useState("auto");
  const [targetLanguage, setTargetLanguage] = useState("English");

  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(false);

  const languages = [
    "English",
    "Hindi",
    "Odia",
    "Bengali",
    "Tamil",
    "Telugu",
    "Kannada",
    "Malayalam",
    "Punjabi",
    "Gujarati",
    "Marathi",
    "Urdu",
    "French",
    "German",
    "Spanish",
    "Italian",
    "Portuguese",
    "Japanese",
    "Korean",
    "Chinese",
    "Russian",
    "Arabic",
  ];

  useEffect(() => {
  fetchHistory();
}, []);

  const fetchHistory = async () => {
    try {
      const res = await translatorService.getHistory();

      setHistory(res.history || []);
    } catch (error) {
      console.error(error);
    }
  };

  const handleTranslate = async () => {
    if (!text.trim()) {
      return toast.error("Please enter text to translate.");
    }

    try {
      setLoading(true);

      const res = await translatorService.translate({
        text,
        sourceLanguage,
        targetLanguage,
      });

      setTranslatedText(res.translation.translatedText);

      toast.success("Translation completed!");

      await fetchHistory();
    } catch (error) {
      console.error(error);

      toast.error(
        error.response?.data?.message ||
          "Translation failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
  if (!translatedText.trim()) {
    return toast.error("Nothing to copy.");
  }

  await navigator.clipboard.writeText(translatedText);

  toast.success("Copied to clipboard!");
};

  const handleClear = () => {
    setText("");
    setTranslatedText("");
  };

  const handleSwap = () => {
    if (sourceLanguage === "auto") return;

    const temp = sourceLanguage;

    setSourceLanguage(targetLanguage);
    setTargetLanguage(temp);

    setText(translatedText);
    setTranslatedText(text);
  };

  const handleDelete = async (id) => {
    try {
      await translatorService.deleteTranslation(id);

      toast.success("Deleted successfully.");

      await fetchHistory();
    } catch (error) {
      toast.error("Failed to delete.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
  <div className="max-w-7xl mx-auto">

    <h1 className="text-3xl font-bold mb-2">
      AI Translator
    </h1>

    <p className="text-gray-400 mb-8">
      Translate text instantly into multiple languages using AI.
    </p>

    {/* Language Selection */}

    <div className="grid md:grid-cols-2 gap-4 mb-6">

      <div>
        <label className="block text-sm mb-2 text-gray-300">
          Source Language
        </label>

        <select
          value={sourceLanguage}
          onChange={(e) =>
            setSourceLanguage(e.target.value)
          }
          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3"
        >
          <option value="auto">
            Auto Detect
          </option>

          {languages.map((lang) => (
            <option key={lang}>
              {lang}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm mb-2 text-gray-300">
          Target Language
        </label>

        <select
          value={targetLanguage}
          onChange={(e) =>
            setTargetLanguage(e.target.value)
          }
          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3"
        >
          {languages.map((lang) => (
            <option key={lang}>
              {lang}
            </option>
          ))}
        </select>
      </div>

    </div>

    {/* Swap */}

    <div className="flex justify-center mb-6">

      <button
        onClick={handleSwap}
        className="bg-cyan-600 hover:bg-cyan-700 px-5 py-2 rounded-lg"
      >
        ⇄ Swap Languages
      </button>

    </div>

    {/* Text Areas */}

    <div className="grid lg:grid-cols-2 gap-6">

      <div className="bg-slate-900 border border-slate-700 rounded-xl p-5">

        <h2 className="font-semibold mb-4">
          Original Text
        </h2>

        <textarea
          value={text}
          onChange={(e) =>
            setText(e.target.value)
          }
          rows={12}
          placeholder="Enter text here..."
          className="w-full bg-slate-800 rounded-lg p-4 resize-none outline-none"
        />

        <p className="text-right text-gray-400 text-sm mt-2">
          {text.length} characters
        </p>

      </div>

      <div className="bg-slate-900 border border-slate-700 rounded-xl p-5">

        <h2 className="font-semibold mb-4">
          Translation
        </h2>

        <textarea
          value={translatedText}
          readOnly
          rows={12}
          placeholder="Translated text will appear here..."
          className="w-full bg-slate-800 rounded-lg p-4 resize-none outline-none"
        />

        <p className="text-right text-gray-400 text-sm mt-2">
          {translatedText.length} characters
        </p>

      </div>

    </div>

    {/* Buttons */}

    <div className="flex flex-wrap gap-4 mt-8">

      <button
        onClick={handleTranslate}
        disabled={loading}
        className="bg-cyan-600 hover:bg-cyan-700 px-6 py-3 rounded-lg disabled:opacity-50"
      >
        {loading
          ? "Translating..."
          : "Translate"}
      </button>

      <button
        onClick={handleCopy}
        className="bg-slate-800 hover:bg-slate-700 px-6 py-3 rounded-lg"
      >
        Copy
      </button>

      <button
        onClick={handleClear}
        className="bg-red-600 hover:bg-red-700 px-6 py-3 rounded-lg"
      >
        Clear
      </button>

    </div>
    {/* Translation History */}

<div className="mt-12">

  <h2 className="text-2xl font-bold mb-6">
    Recent Translations
  </h2>

  {history.length === 0 ? (

    <div className="bg-slate-900 border border-slate-700 rounded-xl p-8 text-center text-gray-400">
      No translation history available.
    </div>

  ) : (

    <div className="space-y-5">

      {history.map((item) => (

        <div
          key={item._id}
          className="bg-slate-900 border border-slate-700 rounded-xl p-5"
        >

          <div className="flex flex-wrap justify-between gap-3 mb-4">

            <div className="text-sm text-cyan-400 font-medium">
              {item.sourceLanguage} → {item.targetLanguage}
            </div>

            <div className="text-xs text-gray-500">
              {new Date(item.createdAt).toLocaleString()}
            </div>

          </div>

          <div className="grid md:grid-cols-2 gap-5">

            <div>

              <h3 className="text-sm font-semibold mb-2 text-gray-300">
                Original
              </h3>

              <div className="bg-slate-800 rounded-lg p-4 whitespace-pre-wrap">
                {item.originalText}
              </div>

            </div>

            <div>

              <h3 className="text-sm font-semibold mb-2 text-gray-300">
                Translation
              </h3>

              <div className="bg-slate-800 rounded-lg p-4 whitespace-pre-wrap">
                {item.translatedText}
              </div>

            </div>

          </div>

          <div className="mt-5 flex justify-end">

            <button
              onClick={() => handleDelete(item._id)}
              className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg"
            >
              Delete
            </button>

          </div>

        </div>

      ))}

    </div>

  )}

</div>

  </div>
</div>
  );
}