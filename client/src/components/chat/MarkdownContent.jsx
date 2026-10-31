import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import hljs from "highlight.js/lib/common";
import { Check, Copy } from "lucide-react";

import "katex/dist/katex.min.css";
import "highlight.js/styles/github-dark.css";
import "./chatMarkdown.css";

/**
 * Safe Markdown renderer for chat messages.
 * - react-markdown does NOT render raw HTML (no rehype-raw) => injected
 *   <script>/<img onerror> from model output or untrusted content is shown
 *   as literal text, never executed.
 * - GFM tables/lists, KaTeX math, syntax-highlighted fenced code with a
 *   per-block copy button, overflow guards so wide content scrolls inside
 *   the bubble instead of breaking the page layout.
 */

const flattenText = (node) => {
  if (node == null) return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(flattenText).join("");
  if (node?.props?.children != null) return flattenText(node.props.children);
  return "";
};

function CodeBlock({ children }) {
  const codeEl = Array.isArray(children) ? children[0] : children;
  const raw = flattenText(codeEl?.props?.children ?? children).replace(/\n$/, "");
  const lang = /language-([\w+#-]+)/.exec(codeEl?.props?.className || "")?.[1] || "";
  const [copied, setCopied] = useState(false);

  let html;
  try {
    html =
      lang && hljs.getLanguage(lang)
        ? hljs.highlight(raw, { language: lang }).value
        : null;
  } catch {
    html = null;
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(raw);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="group/code relative my-3 max-w-full overflow-hidden rounded-lg border border-line bg-[#0d1117]">
      <div className="flex items-center justify-between border-b border-line px-3 py-1.5">
        <span className="text-[11px] font-medium uppercase tracking-wide text-faint">
          {lang || "code"}
        </span>
        <button
          type="button"
          onClick={copy}
          className="flex items-center gap-1 rounded px-2 py-1 text-[11px] text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          aria-label="Copy code"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed">
        {html ? (
          <code
            className={`hljs language-${lang}`}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <code className="hljs">{raw}</code>
        )}
      </pre>
    </div>
  );
}

const mdComponents = {
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,

  code: ({ className, children, ...props }) => {
    // Block code is fully replaced by CodeBlock (via pre) — anything here
    // without a language-* class is inline code.
    if (className && /language-/.test(className)) {
      return (
        <code className={className} {...props}>
          {children}
        </code>
      );
    }
    return (
      <code
        className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.85em] text-cyan"
        {...props}
      >
        {children}
      </code>
    );
  },

  h1: (p) => <h1 className="mt-6 mb-3 text-2xl font-bold text-ink first:mt-0" {...p} />,
  h2: (p) => <h2 className="mt-5 mb-2 text-xl font-bold text-ink first:mt-0" {...p} />,
  h3: (p) => <h3 className="mt-4 mb-2 text-lg font-semibold text-ink first:mt-0" {...p} />,
  h4: (p) => <h4 className="mt-3 mb-1 font-semibold text-ink first:mt-0" {...p} />,
  p: (p) => <p className="my-2 leading-7 text-ink first:mt-0 last:mb-0" {...p} />,

  ul: (p) => <ul className="my-2 list-disc space-y-1 pl-6 text-ink" {...p} />,
  ol: (p) => <ol className="my-2 list-decimal space-y-1 pl-6 text-ink" {...p} />,
  li: (p) => <li className="leading-7 marker:text-faint" {...p} />,

  a: (p) => (
    <a
      className="text-cyan underline decoration-cyan/40 underline-offset-2 break-all hover:decoration-cyan"
      target="_blank"
      rel="noopener noreferrer nofollow"
      {...p}
    />
  ),

  blockquote: (p) => (
    <blockquote
      className="my-3 border-l-2 border-accent/70 bg-surface-2/40 py-1 pl-4 pr-2 text-muted italic"
      {...p}
    />
  ),

  hr: () => <hr className="my-4 border-line" />,

  table: (p) => (
    <div className="my-3 max-w-full overflow-x-auto rounded-lg border border-line">
      <table className="w-full border-collapse text-sm text-ink" {...p} />
    </div>
  ),
  thead: (p) => <thead className="bg-surface-2" {...p} />,
  th: (p) => (
    <th
      className="border-b border-line px-3 py-2 text-left font-semibold text-ink"
      {...p}
    />
  ),
  td: (p) => <td className="border-b border-line px-3 py-2 align-top" {...p} />,

  img: (p) => (
    <img className="my-2 max-h-96 max-w-full rounded-lg border border-line" {...p} />
  ),
};

export default function MarkdownContent({ text }) {
  return (
    <div className="chat-md min-w-0 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={mdComponents}
      >
        {text || ""}
      </ReactMarkdown>
    </div>
  );
}
