import { useEffect, useRef, useState } from "react";
import {
  generateImage,
  editImage,
  getHistory,
  deleteImage,
  resolveImageSrc,
} from "../../services/imageService";
import Button from "../../components/ui/Button";
import { fieldClass, fieldAreaClass } from "../../styles/fieldClasses";

const styles = [
  "Realistic",
  "Anime",
  "Cyberpunk",
  "Fantasy",
  "3D Render",
  "Cartoon",
  "Watercolor",
  "Oil Painting",
  "Pixel Art",
  "Sketch",
];

const aspectRatios = ["1:1", "16:9", "9:16", "4:3"];

export default function ImageAIPage() {
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("Realistic");
  const [aspectRatio, setAspectRatio] = useState("1:1");

  const [loading, setLoading] = useState(false);

  const [generatedImage, setGeneratedImage] = useState(null);

  // ADD THESE TWO
  const [previewImage, setPreviewImage] = useState("");

  // Actual file sent to the server for image-to-image
  const [referenceFile, setReferenceFile] = useState(null);

  // Voice input (Web Speech API)
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const promptBaseRef = useRef("");

  const [history, setHistory] = useState([]);

  const [error, setError] = useState("");

  const loadHistory = async () => {
    try {
      const data = await getHistory();
      setHistory(data.images || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadHistory();

    // Stop any active dictation when the page unmounts
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Already stopped — ignore
      }
    };
  }, []);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      alert("Please enter a prompt.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      // Reference image attached => image-to-image; otherwise text-to-image
      const data = referenceFile
        ? await editImage({
            prompt,
            style,
            aspectRatio,
            imageFile: referenceFile,
          })
        : await generateImage({
            prompt,
            style,
            aspectRatio,
          });

      setGeneratedImage(data.image);

      await loadHistory();
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteImage(id);

      if (generatedImage?._id === id) {
        setGeneratedImage(null);
      }

      await loadHistory();
    } catch (err) {
      alert(err.message);
    }
  };

  const downloadImage = async (url) => {
    try {
      const response = await fetch(url);

      const blob = await response.blob();

      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = blobUrl;
      link.download = `ladora-image-${Date.now()}.png`;

      document.body.appendChild(link);

      link.click();

      document.body.removeChild(link);

      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error(error);

      window.open(url, "_blank");
    }
  };

  const copyPrompt = () => {
    navigator.clipboard.writeText(prompt);
    alert("Prompt copied!");
  };
  const handleImageUpload = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    setReferenceFile(file);
    setPreviewImage(URL.createObjectURL(file));
  };

  const removeReferenceImage = () => {
    if (previewImage) {
      URL.revokeObjectURL(previewImage);
    }

    setPreviewImage("");
    setReferenceFile(null);
  };

  // ==========================
  // Voice Input (speak your prompt)
  // ==========================
  const startVoiceInput = () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(
        "Speech recognition is not supported in this browser. Try Chrome or Edge."
      );
      return;
    }

    // Stop a previous instance first
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Already stopped — ignore
      }
    }

    const recognition = new SpeechRecognition();

    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = true;

    // Dictation APPENDS to whatever is already typed
    promptBaseRef.current = prompt.trim() ? `${prompt.trim()} ` : "";

    recognition.onstart = () => {
      setIsListening(true);
      setError("");
    };

    recognition.onresult = (event) => {
      let transcript = "";

      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }

      setPrompt(promptBaseRef.current + transcript.trim());
    };

    recognition.onerror = (event) => {
      setIsListening(false);

      if (event.error === "not-allowed") {
        setError("Microphone permission was denied.");
        return;
      }

      if (event.error === "no-speech") {
        setError("No speech detected. Try again.");
        return;
      }

      if (event.error !== "aborted") {
        setError("Voice recognition failed. Please try again.");
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopVoiceInput = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Already stopped — ignore
    }

    setIsListening(false);
  };
  return (
    <div className="text-ink">

      <div className="max-w-7xl mx-auto">

        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Image AI
        </h1>

        <p className="text-muted mb-8">
          Type or speak your prompt — create text-to-image, or upload a
          reference for image-to-image, with Pollinations AI.
        </p>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Left Panel */}
          <div className="lg:col-span-1 bg-surface-1 rounded-2xl p-6 border border-line">

            <h2 className="text-xl font-semibold mb-4">
              Create Image
            </h2>

            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm text-muted">
                Prompt
              </label>

              <button
                type="button"
                onClick={isListening ? stopVoiceInput : startVoiceInput}
                title={
                  isListening
                    ? "Stop voice input"
                    : "Speak your prompt (voice to text)"
                }
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  isListening
                    ? "bg-red-500 text-white animate-pulse"
                    : "bg-surface-2 hover:bg-line text-ink"
                }`}
              >
                {isListening ? "● Listening… Tap to stop" : "🎤 Speak"}
              </button>
            </div>

            <textarea
              rows={8}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the image you want to generate..."
              className={`resize-none ${fieldAreaClass}`}
            />

            <div className="mt-6">
              <div className="mt-6">

                <label className="block text-sm text-muted mb-2">
                  Reference Image {referenceFile ? "(image-to-image)" : "(Optional)"}
                </label>

                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="w-full bg-surface-2 border border-line rounded-xl p-3 text-sm
    file:mr-4 file:px-4 file:py-2
    file:rounded-lg file:border-0
    file:bg-accent file:text-ink
    file:cursor-pointer"
                />

                {previewImage && (
                  <div className="mt-4">

                    <img
                      src={previewImage}
                      alt="Preview"
                      className="w-full h-52 object-cover rounded-xl border border-line"
                    />

                    <Button
                      plain
                      variant="danger"
                      size="sm"
                      fullWidth
                      onClick={removeReferenceImage}
                      className="mt-3"
                    >
                      Remove Image
                    </Button>

                  </div>
                )}

              </div>

              <label className="block text-sm text-muted mb-3">
                Style
              </label>

              <div className="flex flex-wrap gap-2">

                {styles.map((item) => (

                  <button
                    key={item}
                    onClick={() => setStyle(item)}
                    className={`px-4 py-2 rounded-full transition-all ${style === item
                      ? "bg-accent"
                      : "bg-surface-2 hover:bg-line"
                      }`}
                  >
                    {item}
                  </button>

                ))}

              </div>

            </div>

            <div className="mt-6">

              <label className="block text-sm text-muted mb-2">
                Aspect Ratio
              </label>

              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value)}
                className={fieldClass}
              >
                {aspectRatios.map((ratio) => (
                  <option key={ratio} value={ratio}>
                    {ratio}
                  </option>
                ))}
              </select>

            </div>

            <Button
              plain
              fullWidth
              size="md"
              onClick={handleGenerate}
              disabled={loading}
              className="mt-8"
            >
              {loading
                ? referenceFile
                  ? "Creating from Reference…"
                  : "Generating..."
                : referenceFile
                  ? "Create from Reference Image"
                  : "Generate Image"}
            </Button>

            {error && (
              <div className="mt-4 bg-red-500/10 border border-red-500 rounded-xl p-3 text-red-400">
                {error}
              </div>
            )}

          </div>

          {/* Right Panel */}
          <div className="lg:col-span-2">
            {generatedImage ? (
              <div className="bg-surface-1 border border-line rounded-2xl p-6">

                <img
                  src={resolveImageSrc(generatedImage.imageUrl)}
                  alt={generatedImage.prompt}
                  className="w-full rounded-xl object-cover cursor-pointer hover:scale-[1.01] transition"
                  onClick={() =>
                    window.open(resolveImageSrc(generatedImage.imageUrl), "_blank")
                  }
                />

                <div className="mt-6 space-y-4">

                  <div>
                    <h3 className="text-lg font-semibold">
                      Prompt
                    </h3>

                    <p className="text-muted mt-2 whitespace-pre-wrap">
                      {generatedImage.prompt}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">

                    <div className="bg-surface-2 rounded-xl p-4">
                      <p className="text-muted text-sm">
                        Style
                      </p>

                      <p className="font-semibold mt-1">
                        {generatedImage.style}
                      </p>
                    </div>

                    <div className="bg-surface-2 rounded-xl p-4">
                      <p className="text-muted text-sm">
                        Aspect Ratio
                      </p>

                      <p className="font-semibold mt-1">
                        {generatedImage.aspectRatio}
                      </p>
                    </div>

                  </div>

                  <div className="flex flex-wrap gap-3">

                    <Button
                      plain
                      size="md"
                      onClick={() =>
                        downloadImage(resolveImageSrc(generatedImage.imageUrl))
                      }
                    >
                      Download
                    </Button>

                    <Button
                      plain
                      size="md"
                      onClick={copyPrompt}
                    >
                      Copy Prompt
                    </Button>

                    <Button
                      plain
                      variant="danger"
                      size="md"
                      onClick={() =>
                        handleDelete(generatedImage._id)
                      }
                    >
                      Delete
                    </Button>

                  </div>

                </div>

              </div>
            ) : (
              <div className="bg-surface-1 border border-dashed border-line rounded-2xl p-16 flex flex-col items-center justify-center text-center">

                <div className="text-7xl mb-6">
                  🎨
                </div>

                <h2 className="text-2xl font-semibold mb-2">
                  No Image Generated Yet
                </h2>

                <p className="text-muted max-w-md">
                  Enter a prompt, choose your preferred style and aspect
                  ratio, then click <strong>Generate Image</strong> to create
                  your first AI artwork.
                </p>

              </div>
            )}

            <div className="mt-10">

              <h2 className="text-2xl font-bold mb-6">
                Image History
              </h2>
              {history.length === 0 ? (
                <div className="bg-surface-1 border border-line rounded-2xl p-10 text-center text-muted">
                  No generated images yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">

                  {history.map((image) => (

                    <div
                      key={image._id}
                      className="bg-surface-1 border border-line rounded-2xl overflow-hidden hover:border-accent transition-all"
                    >

                      <img
                        src={resolveImageSrc(image.imageUrl)}
                        alt={image.prompt}
                        className="w-full h-64 object-cover"
                      />

                      <div className="p-5">

                        <p className="font-semibold line-clamp-2">
                          {image.prompt}
                        </p>

                        <div className="flex justify-between text-sm text-muted mt-3">

                          <span>{image.style}</span>

                          <span>{image.aspectRatio}</span>

                        </div>

                        <div className="flex gap-2 mt-5">

                          <Button
                            plain
                            size="sm"
                            className="flex-1"
                            onClick={() => {
                              setGeneratedImage({ ...image });

                              window.scrollTo({
                                top: 0,
                                behavior: "smooth",
                              });
                            }}
                          >
                            View
                          </Button>

                          <Button
                            plain
                            size="sm"
                            className="flex-1"
                            onClick={() =>
                              downloadImage(resolveImageSrc(image.imageUrl))
                            }
                          >
                            Download
                          </Button>

                          <Button
                            plain
                            variant="danger"
                            size="sm"
                            onClick={() => handleDelete(image._id)}
                          >
                            Delete
                          </Button>

                        </div>

                      </div>

                    </div>

                  ))}

                </div>
              )}

            </div>

          </div>

        </div>

      </div>

    </div>
  );
}