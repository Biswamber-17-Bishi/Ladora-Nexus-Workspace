import { useEffect, useState } from "react";
import { History } from "lucide-react";
import toast from "react-hot-toast";

import translatorService from "../../services/translatorService";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import { fieldClass, fieldAreaClass } from "../../styles/fieldClasses";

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

  const fetchHistory = async () => {
    try {
      const res = await translatorService.getHistory();

      setHistory(res.history || []);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
  fetchHistory();
}, []);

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
    } catch {
      toast.error("Failed to delete.");
    }
  };

  return (
    <div className="text-ink">
  <div className="max-w-7xl mx-auto">

    <h1 className="mb-2 text-3xl font-bold tracking-tight sm:text-4xl">
      AI Translator
    </h1>

    <p className="text-muted mb-8">
      Translate text instantly into multiple languages using AI.
    </p>

    {/* Language Selection */}

    <div className="grid md:grid-cols-2 gap-4 mb-6">

      <div>
        <label className="block text-sm mb-2 text-muted">
          Source Language
        </label>

        <select
          value={sourceLanguage}
          onChange={(e) =>
            setSourceLanguage(e.target.value)
          }
          className={fieldClass}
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
        <label className="block text-sm mb-2 text-muted">
          Target Language
        </label>

        <select
          value={targetLanguage}
          onChange={(e) =>
            setTargetLanguage(e.target.value)
          }
          className={fieldClass}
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

      <Button
        plain
        size="sm"
        onClick={handleSwap}
      >
        ⇄ Swap Languages
      </Button>

    </div>

    {/* Text Areas */}

    <div className="grid lg:grid-cols-2 gap-6">

      <div className="bg-surface-1 border border-line rounded-xl p-5">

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
          className={`resize-none ${fieldAreaClass}`}
        />

        <p className="text-right text-muted text-sm mt-2">
          {text.length} characters
        </p>

      </div>

      <div className="bg-surface-1 border border-line rounded-xl p-5">

        <h2 className="font-semibold mb-4">
          Translation
        </h2>

        <textarea
          value={translatedText}
          readOnly
          rows={12}
          placeholder="Translated text will appear here..."
          className={`resize-none ${fieldAreaClass}`}
        />

        <p className="text-right text-muted text-sm mt-2">
          {translatedText.length} characters
        </p>

      </div>

    </div>

    {/* Buttons */}

    <div className="flex flex-wrap gap-4 mt-8">

      <Button
        plain
        type="button"
        onClick={handleTranslate}
        disabled={loading}
      >
        {loading
          ? "Translating..."
          : "Translate"}
      </Button>

      <Button
        plain
        type="button"
        variant="secondary"
        onClick={handleCopy}
      >
        Copy
      </Button>

      <Button
        plain
        type="button"
        variant="danger"
        onClick={handleClear}
      >
        Clear
      </Button>

    </div>
    {/* Translation History */}

<div className="mt-12">

  <h2 className="text-2xl font-bold mb-6">
    Recent Translations
  </h2>

  {history.length === 0 ? (

    <EmptyState
      icon={History}
      title="No translation history"
      description="Your translation history will appear here."
    />

  ) : (

    <div className="space-y-5">

      {history.map((item) => (

        <div
          key={item._id}
          className="bg-surface-1 border border-line rounded-xl p-5"
        >

          <div className="flex flex-wrap justify-between gap-3 mb-4">

            <div className="text-sm text-cyan font-medium">
              {item.sourceLanguage} → {item.targetLanguage}
            </div>

            <div className="text-xs text-faint">
              {new Date(item.createdAt).toLocaleString()}
            </div>

          </div>

          <div className="grid md:grid-cols-2 gap-5">

            <div>

              <h3 className="text-sm font-semibold mb-2 text-muted">
                Original
              </h3>

              <div className="bg-surface-2 rounded-lg p-4 whitespace-pre-wrap">
                {item.originalText}
              </div>

            </div>

            <div>

              <h3 className="text-sm font-semibold mb-2 text-muted">
                Translation
              </h3>

              <div className="bg-surface-2 rounded-lg p-4 whitespace-pre-wrap">
                {item.translatedText}
              </div>

            </div>

          </div>

          <div className="mt-5 flex justify-end">

            <Button
              plain
              size="sm"
              variant="danger"
              onClick={() => handleDelete(item._id)}
            >
              Delete
            </Button>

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