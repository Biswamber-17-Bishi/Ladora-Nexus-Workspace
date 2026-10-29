import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import clsx from "clsx";
import { twMerge } from "tailwind-merge";

export default function Input({
  type = "text",
  id,
  name,
  value,
  onChange,
  placeholder,
  icon: Icon,
  className = "",
  label,
  error,
  helperText,
  disabled = false,
  required = false,
  autoComplete,
  size = "md",
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === "password";
  const inputType = isPassword
    ? showPassword
      ? "text"
      : "password"
    : type;

  const inputId = id || name;

  const sizes = {
    sm: "h-10 text-sm",
    md: "h-11 text-sm",
    lg: "h-12 text-base",
  };

  return (
    <div className={clsx("w-full", className)}>
      {label && (
        <label
          htmlFor={inputId}
          className="mb-2 block text-sm font-medium text-muted"
        >
          {label}
          {required && (
            <span className="ml-1 text-red-400">*</span>
          )}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <Icon
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />
        )}

        <input
          id={inputId}
          name={name}
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={!!error}
          className={twMerge(clsx(
            "w-full rounded-xl border border-line bg-surface-2 px-4 text-ink placeholder:text-faint transition-all duration-200",
            "focus:border-accent/70 focus:outline-none focus:ring-2 focus:ring-accent/25",
            "disabled:cursor-not-allowed disabled:opacity-60",
            Icon && "pl-11",
            isPassword && "pr-11",
            error && "border-red-400/60 focus:border-red-400 focus:ring-red-400/25",
            sizes[size] || sizes.md
          ))}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={
              showPassword ? "Hide password" : "Show password"
            }
            className="absolute right-4 top-1/2 -translate-y-1/2 text-muted transition-colors hover:text-ink"
          >
            {showPassword ? (
              <EyeOff size={18} />
            ) : (
              <Eye size={18} />
            )}
          </button>
        )}
      </div>

      {error ? (
        <p className="mt-2 text-sm text-red-400">
          {error}
        </p>
      ) : helperText ? (
        <p className="mt-2 text-sm text-faint">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}