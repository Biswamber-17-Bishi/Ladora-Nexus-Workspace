import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function Input({
  type = "text",
  name,
  value,
  onChange,
  placeholder,
  icon: Icon,
  className = "",
}) {
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === "password";

  return (
    <div className={`relative ${className}`}>
      {Icon && (
        <Icon
          size={20}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
        />
      )}

      <input
        type={isPassword ? (showPassword ? "text" : "password") : type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`
          w-full
          rounded-2xl
          border
          border-slate-700
          bg-slate-900/70
          py-3
          ${Icon ? "pl-12" : "pl-4"}
          ${isPassword ? "pr-12" : "pr-4"}
          text-white
          placeholder:text-slate-400
          backdrop-blur-md
          transition-all
          duration-300
          focus:border-blue-500
          focus:ring-2
          focus:ring-blue-500/30
          outline-none
        `}
      />

      {isPassword && (
        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
        >
          {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      )}
    </div>
  );
}