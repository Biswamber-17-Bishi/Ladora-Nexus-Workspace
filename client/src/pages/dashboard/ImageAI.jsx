import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Expand,
  Image as ImageIcon,
  Mic,
  Palette,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Wand2,
  X,
} from "lucide-react";

import {
  generateImage,
  editImage,
  getHistory,
  deleteImage,
  resolveImageSrc,
} from "../../services/imageService";
import PageHeader from "../../components/shared/PageHeader";
import Panel from "../../components/shared/Panel";
import ModuleShell from "../../components/shared/ModuleShell";
import LanguageSelect from "../../components/shared/LanguageSelect";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import { useOutputLanguage } from "../../lib/outputLanguage";
import { speechLocale } from "../../data/languages";
import { fieldAreaClass } from "../../styles/fieldClasses";

const STYLES = [
  { name: "Realistic", hint: "Photographic detail" },
  { name: "Anime", hint: "Bold cel shading" },
  { name: "Cyberpunk", hint: "Neon and chrome" },
  { name: "Fantasy", hint: "Mythic worlds" },
  { name: "3D Render", hint: "Studio lighting" },
  { name: "Cartoon", hint: "Playful outlines" },
  { name: "Watercolor", hint: "Soft washes" },
  { name: "Oil Painting", hint: "Textured brushwork" },
  { name: "Pixel Art", hint: "Retro sprites" },
  { name: "Sketch", hint: "Pencil study" },
];

const ASPECT_RATIOS = [
  { value: "1:1", label: "Square", ratio: "1 / 1" },
  { value: "16:9", label: "Wide", ratio: "16 / 9" },
  { value: "9:16", label: "Portrait", ratio: "9 / 16" },
  { value: "4:3", label: "Classic", ratio: "4 / 3" },
];

const PROMPT_IDEAS = [
  "A misty mountain village at sunrise, cinematic light",
  "Product shot of a matte black smartwatch on stone",
  "Neon-lit street market in the rain, reflective puddles",
  "Isometric illustration of a cosy reading nook",
];

export default function ImageAIPage() {
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("Realistic");
  const [aspectRatio, setAspectRatio] = useState("1:1");

  const [loading, setLoading] = useState(false);
  const [generatedImage, setGeneratedImage] = useState(null);

  const [previewImage, setPreviewImage] = useState("");
  const [referenceFile, setReferenceFile] = useState(null);

  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const promptBaseRef = useRef("");

  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");
  const [lightbox, setLightbox] = useState(null);
  const [dragging, setDragging] = useState(false);

  const languageCode = useOutputLanguage();

  const loadHistory = async () => {
    try {
      const data = await getHistory();
      setHistory(data.images || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    let alive = true;

    getHistory()
      .then((data) => {
        if (alive) setHistory(data.images || []);
      })
      .catch((err) => console.error(err));

    // Stop any active dictation when the page unmounts
    return () => {
      alive = false;
      try {
        recognitionRef.current?.stop();
      } catch {
        // Already stopped - ignore
      }
    };
  }, []);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter a prompt.");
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
      toast.success(
        referenceFile ? "Image created from your reference." : "Image generated."
      );

      await loadHistory();
    } catch (err) {
      console.error(err);
      setError(err.message);
      toast.error(err.message || "Image generation failed.");
    } finally {
      setLoading(false);
    }
  };

  // Enter generates; Shift+Enter keeps a line break in the prompt.
  const handlePromptKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      if (!loading) handleGenerate();
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteImage(id);

      if (generatedImage?._id === id) {
        setGeneratedImage(null);
      }

      await loadHistory();
      toast.success("Image deleted.");
    } catch (err) {
      toast.error(err.message || "Could not delete image.");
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
      toast.success("Download started.");
    } catch (error) {
      console.error(error);
      window.open(url, "_blank");
    }
  };

  const copyPrompt = async (value = prompt) => {
    if (!value?.trim()) {
      toast.error("Nothing to copy.");
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      toast.success("Prompt copied.");
    } catch {
      toast.error("Could not copy prompt.");
    }
  };

  const applyReference = (file) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }

    if (previewImage) {
      URL.revokeObjectURL(previewImage);
    }

    setReferenceFile(file);
    setPreviewImage(URL.createObjectURL(file));
    setError("");
  };

  const handleImageUpload = (e) => {
    applyReference(e.target.files?.[0]);
  };

  const removeReferenceImage = () => {
    if (previewImage) {
      URL.revokeObjectURL(previewImage);
    }

    setPreviewImage("");
    setReferenceFile(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    applyReference(e.dataTransfer.files?.[0]);
  };

  // ==========================
  // Voice Input (speak your prompt)
  // ==========================
  const startVoiceInput = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(
        "Speech recognition is not supported in this browser. Try Chrome or Edge."
      );
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Already stopped - ignore
      }
    }

    const recognition = new SpeechRecognition();

    recognition.lang = speechLocale(languageCode);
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
      // Already stopped - ignore
    }

    setIsListening(false);
  };

  const activeRatio =
    ASPECT_RATIOS.find((item) => item.value === aspectRatio) || ASPECT_RATIOS[0];

  return (
    <ModuleShell module="image" className="space-y-6 text-ink">
      <PageHeader
        eyebrow="Creative studio"
        icon={ImageIcon}
        title="Turn a sentence into an image"
        description="Describe the scene, choose a style and framing, then generate. Add a reference image to restyle something you already have."
        actions={
          <>
            <LanguageSelect
              id="image-language"
              label="Prompt language"
              title="Write prompts in any language — they are translated for the image model"
            />
            <span className="module-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium">
              <Palette size={14} aria-hidden="true" />
              {STYLES.length} styles
            </span>
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        {/* Controls */}
        <div className="space-y-4">
          <Panel
            icon={Wand2}
            title="Prompt"
            description="Be specific about subject, lighting, and mood."
            actions={
              <button
                type="button"
                onClick={isListening ? stopVoiceInput : startVoiceInput}
                aria-pressed={isListening}
                title={
                  isListening
                    ? "Stop voice input"
                    : "Speak your prompt (voice to text)"
                }
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isListening
                    ? "bg-red-500 text-white"
                    : "module-chip module-chip-hover"
                }`}
              >
                {isListening ? (
                  <>
                    <Square size={12} aria-hidden="true" />
                    Stop
                  </>
                ) : (
                  <>
                    <Mic size={13} aria-hidden="true" />
                    Speak
                  </>
                )}
              </button>
            }
          >
            <label htmlFor="image-prompt" className="sr-only">
              Image prompt
            </label>
            <textarea
              id="image-prompt"
              rows={5}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={handlePromptKeyDown}
              placeholder="Describe the image you want to generate..."
              className={`resize-none ${fieldAreaClass}`}
            />

            <p className="mt-1.5 text-[11px] text-faint">
              Enter generates · Shift+Enter adds a new line · prompts in any
              language are translated for the image model
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-faint">Ideas:</span>
              {PROMPT_IDEAS.slice(0, 2).map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setPrompt(idea)}
                  className="max-w-full truncate rounded-full border border-line bg-surface-2/60 px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-[var(--module-ring)] hover:text-ink"
                >
                  {idea}
                </button>
              ))}
            </div>
          </Panel>

          <Panel
            icon={Upload}
            title="Reference image"
            description="Optional - restyle an existing image instead of starting from scratch."
            actions={
              referenceFile && (
                <span className="module-chip rounded-full px-2.5 py-1 text-[11px] font-semibold">
                  Image-to-image
                </span>
              )
            }
          >
            <label
              htmlFor="image-reference"
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center transition-colors focus-within:border-[var(--module)] focus-within:bg-[var(--module-soft)] ${
                dragging
                  ? "border-[var(--module)] bg-[var(--module-soft)]"
                  : "border-line bg-bg-deep/40 hover:border-[var(--module-ring)]"
              }`}
            >
              <span className="module-icon flex h-10 w-10 items-center justify-center rounded-xl">
                <Upload size={18} aria-hidden="true" />
              </span>
              <span className="text-sm font-medium text-ink">
                {referenceFile ? "Replace reference" : "Drop an image or browse"}
              </span>
              <span className="text-[11px] text-faint">
                PNG, JPG or WebP · drag and drop supported
              </span>
              <input
                id="image-reference"
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="sr-only"
              />
            </label>

            {previewImage && (
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-line bg-surface-2/40 p-2.5">
                <img
                  src={previewImage}
                  alt="Reference preview"
                  className="h-16 w-16 shrink-0 rounded-lg object-cover"
                />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-ink">
                    {referenceFile?.name}
                  </p>
                  <p className="text-[11px] text-faint">
                    Used as the visual base for your prompt.
                  </p>
                </div>

                <Button
                  plain
                  variant="ghost"
                  size="icon"
                  onClick={removeReferenceImage}
                  aria-label="Remove reference image"
                  title="Remove"
                >
                  <X size={16} />
                </Button>
              </div>
            )}
          </Panel>

          <Panel icon={Palette} title="Style">
            <div
              role="group"
              aria-label="Image style"
              className="flex flex-wrap gap-2"
            >
              {STYLES.map((item) => {
                const active = style === item.name;

                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setStyle(item.name)}
                    aria-pressed={active}
                    title={item.hint}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "module-chip"
                        : "border-line bg-surface-2/60 text-muted hover:border-[var(--module-ring)] hover:text-ink"
                    }`}
                  >
                    {active && <Check size={12} aria-hidden="true" />}
                    {item.name}
                  </button>
                );
              })}
            </div>

            <div className="mt-5">
              <p className="mb-2 text-xs font-medium text-muted">Aspect ratio</p>
              <div
                role="group"
                aria-label="Aspect ratio"
                className="grid grid-cols-4 gap-2"
              >
                {ASPECT_RATIOS.map((item) => {
                  const active = aspectRatio === item.value;

                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setAspectRatio(item.value)}
                      aria-pressed={active}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-[11px] font-medium transition-colors ${
                        active
                          ? "module-chip"
                          : "border-line bg-surface-2/50 text-muted hover:border-[var(--module-ring)] hover:text-ink"
                      }`}
                    >
                      <span
                        className={`block rounded-sm border ${
                          active ? "border-current" : "border-muted/60"
                        }`}
                        style={{
                          width: 20,
                          aspectRatio: item.ratio,
                          background: active
                            ? "var(--module-soft-hover)"
                            : "transparent",
                        }}
                        aria-hidden="true"
                      />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </Panel>

          <Button
            plain
            variant="module"
            fullWidth
            size="md"
            onClick={handleGenerate}
            disabled={loading}
            loading={loading}
            leftIcon={<Sparkles size={17} />}
          >
            {loading
              ? referenceFile
                ? "Creating from reference..."
                : "Generating..."
              : referenceFile
                ? "Create from reference"
                : "Generate image"}
          </Button>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300"
            >
              {error}
            </div>
          )}
        </div>

        {/* Canvas */}
        <div className="space-y-4">
          <Panel
            icon={ImageIcon}
            title="Canvas"
            description={
              generatedImage
                ? "Your latest render. Click to open full size."
                : "Your generated image will appear here."
            }
            actions={
              generatedImage && (
                <>
                  <Button
                    plain
                    variant="moduleSoft"
                    size="sm"
                    onClick={() => setLightbox(generatedImage)}
                    leftIcon={<Expand size={15} />}
                  >
                    Expand
                  </Button>
                  <Button
                    plain
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      downloadImage(resolveImageSrc(generatedImage.imageUrl))
                    }
                    leftIcon={<Download size={15} />}
                  >
                    Download
                  </Button>
                </>
              )
            }
          >
            {generatedImage ? (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setLightbox(generatedImage)}
                  className="group relative block w-full overflow-hidden rounded-xl border border-line bg-bg-deep/60 outline-none focus-visible:ring-2 focus-visible:ring-[var(--module)]"
                  aria-label="Open generated image full size"
                >
                  <img
                    src={resolveImageSrc(generatedImage.imageUrl)}
                    alt={generatedImage.prompt}
                    className="max-h-[520px] w-full object-contain"
                  />
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-opacity duration-200 group-hover:bg-black/25 group-hover:opacity-100">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur">
                      <Expand size={19} aria-hidden="true" />
                    </span>
                  </span>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="module-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold">
                    <Palette size={12} aria-hidden="true" />
                    {generatedImage.style}
                  </span>
                  <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-faint">
                    {generatedImage.aspectRatio}
                  </span>

                  <div className="ml-auto flex items-center gap-1">
                    <Button
                      plain
                      variant="ghost"
                      size="sm"
                      onClick={() => copyPrompt(generatedImage.prompt)}
                      leftIcon={<Copy size={14} />}
                    >
                      Copy prompt
                    </Button>
                    <Button
                      plain
                      variant="dangerGhost"
                      size="icon"
                      onClick={() => handleDelete(generatedImage._id)}
                      aria-label="Delete this image"
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>

                <p className="rounded-xl border border-line bg-bg-deep/40 px-3.5 py-3 text-sm leading-6 text-muted">
                  {generatedImage.prompt}
                </p>
              </div>
            ) : (
              <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-line bg-bg-deep/30 px-6 py-12 text-center">
                <span
                  className="mb-5 flex items-center justify-center rounded-2xl border border-[var(--module-ring)] bg-[var(--module-soft)] text-[var(--module-text)]"
                  style={{ width: 88, aspectRatio: activeRatio.ratio }}
                  aria-hidden="true"
                >
                  <Palette size={30} strokeWidth={1.5} />
                </span>

                <p className="text-base font-semibold text-ink">
                  Nothing on the canvas yet
                </p>
                <p className="mt-1 max-w-sm text-sm leading-6 text-faint">
                  Write a prompt, pick a style, and generate. Your{" "}
                  {activeRatio.label.toLowerCase()} framing is ready.
                </p>
              </div>
            )}
          </Panel>

          <Panel
            icon={ArrowUpRight}
            title="Gallery"
            description={`${history.length} saved ${
              history.length === 1 ? "image" : "images"
            }`}
          >
            {history.length === 0 ? (
              <EmptyState
                icon={ImageIcon}
                title="No images yet"
                description="Every image you generate is saved here automatically."
              />
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {history.map((image) => (
                  <figure
                    key={image._id}
                    className="group overflow-hidden rounded-xl border border-line bg-bg-deep/40 transition-colors hover:border-[var(--module-ring)]"
                  >
                    <button
                      type="button"
                      onClick={() => setLightbox(image)}
                      className="relative block w-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--module)]"
                      aria-label={`Preview: ${image.prompt}`}
                    >
                      <img
                        src={resolveImageSrc(image.imageUrl)}
                        alt={image.prompt}
                        loading="lazy"
                        className="h-32 w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
                      />
                    </button>

                    <figcaption className="space-y-2 p-2.5">
                      <p className="line-clamp-2 text-[11px] leading-4 text-muted">
                        {image.prompt}
                      </p>

                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase tracking-wide text-faint">
                          {image.style}
                        </span>

                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => setGeneratedImage({ ...image })}
                            className="flex h-7 w-7 items-center justify-center rounded-md text-faint transition-colors hover:bg-surface-2 hover:text-ink"
                            aria-label="Load image on canvas"
                            title="Load on canvas"
                          >
                            <ArrowUpRight size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              downloadImage(resolveImageSrc(image.imageUrl))
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-md text-faint transition-colors hover:bg-surface-2 hover:text-ink"
                            aria-label="Download image"
                            title="Download"
                          >
                            <Download size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(image._id)}
                            className="flex h-7 w-7 items-center justify-center rounded-md text-faint transition-colors hover:bg-red-500/10 hover:text-red-400"
                            aria-label="Delete image"
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
            aria-label="Close preview"
          >
            <X size={20} />
          </button>

          <figure
            className="max-h-[88vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-black/60"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={resolveImageSrc(lightbox.imageUrl)}
              alt={lightbox.prompt}
              className="max-h-[70vh] w-full object-contain"
            />

            <figcaption className="flex flex-wrap items-center gap-3 border-t border-white/10 px-4 py-3">
              <p className="line-clamp-1 min-w-0 flex-1 text-sm text-white/80">
                {lightbox.prompt}
              </p>
              <button
                type="button"
                onClick={() => copyPrompt(lightbox.prompt)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/10"
              >
                <Copy size={13} aria-hidden="true" /> Copy
              </button>
              <button
                type="button"
                onClick={() => downloadImage(resolveImageSrc(lightbox.imageUrl))}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-black transition-colors hover:bg-white/85"
              >
                <Download size={13} aria-hidden="true" /> Download
              </button>
            </figcaption>
          </figure>
        </div>
      )}
    </ModuleShell>
  );
}
