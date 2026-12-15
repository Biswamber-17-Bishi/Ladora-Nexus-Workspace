import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import clsx from "clsx";
import { twMerge } from "tailwind-merge";

const sizes = {
  sm: "h-10 text-sm",
  md: "h-11 text-sm",
  lg: "h-12 text-base",
};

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
  const generatedId = useId();

  const isPassword = type === "password";
  const inputType = isPassword
    ? showPassword
      ? "text"
      : "password"
    : type;

  const inputId = id || name || generatedId;
  const messageId = `${inputId}-message`;
  const showMessage = Boolean(error || helperText);

  return (
    <div className={clsx("w-full", className)}>
      {label && (
        <label
          htmlFor={inputId}
          className="mb-2 block text-sm font-medium text-muted"
        >
          {label}
          {required && (
            <span className="ml-1 text-red-400" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <Icon
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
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
          required={required}
          aria-invalid={!!error}
          aria-required={required || undefined}
          aria-describedby={showMessage ? messageId : undefined}
          className={twMerge(clsx(
            "w-full rounded-xl border border-line bg-surface-2 px-4 text-ink placeholder:text-faint transition-[color,background-color,border-color,box-shadow] duration-200",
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
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={
              showPassword ? "Hide password" : "Show password"
            }
            aria-pressed={showPassword}
            className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:text-ink"
          >
            {showPassword ? (
              <EyeOff size={18} aria-hidden="true" />
            ) : (
              <Eye size={18} aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {showMessage && (
        <p
          id={messageId}
          role={error ? "alert" : undefined}
          className={clsx(
            "mt-2 text-sm",
            error ? "text-red-400" : "text-faint"
          )}
        >
          {error || helperText}
        </p>
      )}
    </div>
  );
}