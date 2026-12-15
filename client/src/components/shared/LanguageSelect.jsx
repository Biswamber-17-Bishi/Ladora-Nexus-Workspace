import { ChevronDown, Languages } from "lucide-react";

import { OUTPUT_LANGUAGES, getLanguage, languageLabel } from "../../data/languages";
import {
  setOutputLanguage,
  useOutputLanguage,
} from "../../lib/outputLanguage";

/**
 * Compact "AI writes in" selector shared by every module.
 *
 * The value lives in a global store, so changing it here also changes the
 * reply language for chat, PDF, resume, email, voice and dataset answers.
 */
export default function LanguageSelect({
  id = "output-language",
  label = "AI reply language",
  className = "",
  title = "Choose the language the assistant writes in",
  onChange,
}) {
  const code = useOutputLanguage();
  const active = getLanguage(code);

  return (
    <div
      className={[
        "inline-flex h-9 max-w-full items-center gap-1.5 rounded-full border border-[var(--module-ring)] bg-[var(--module-soft)] pl-2.5 pr-2 text-[var(--module-text)]",
        className,
      ].join(" ")}
      title={`${title} — currently ${active.name}`}
    >
      <Languages size={14} className="shrink-0" aria-hidden="true" />

      <label htmlFor={id} className="sr-only">
        {label}
      </label>

      <span className="relative flex min-w-0 items-center">
        <select
          id={id}
          value={code}
          onChange={(event) => {
            const next = event.target.value;
            setOutputLanguage(next);
            onChange?.(next);
          }}
          aria-label={label}
          className="max-w-[8.75rem] cursor-pointer appearance-none truncate bg-transparent pr-4 text-xs font-semibold text-inherit outline-none"
        >
          {OUTPUT_LANGUAGES.map((language) => (
            <option key={language.code} value={language.code}>
              {languageLabel(language)}
            </option>
          ))}
        </select>

        <ChevronDown
          size={12}
          className="pointer-events-none absolute right-0 shrink-0 opacity-80"
          aria-hidden="true"
        />
      </span>
    </div>
  );
}
