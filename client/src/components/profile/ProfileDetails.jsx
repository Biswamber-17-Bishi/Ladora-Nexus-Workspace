import { useState } from "react";
import {
  Coins,
  Globe2,
  ImageIcon,
  Languages,
  Mail,
  MapPin,
  Phone,
  Clock,
  UserRound,
} from "lucide-react";
import toast from "react-hot-toast";

import Input from "../ui/Input";
import Button from "../ui/Button";
import { fieldAreaClass, fieldClass } from "../../styles/fieldClasses";
import { updateProfile } from "../../services/userService";
import { useAuth } from "../../context/auth";

const TIMEZONES = [
  "UTC",
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Paris",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Sao_Paulo",
  "Australia/Sydney",
];

const LANGUAGES = [
  ["en", "English"],
  ["hi", "हिन्दी (Hindi)"],
  ["bn", "বাংলা (Bengali)"],
  ["ta", "தமிழ் (Tamil)"],
  ["te", "తెలుగు (Telugu)"],
  ["mr", "मराठी (Marathi)"],
  ["gu", "ગુજરાતી (Gujarati)"],
  ["kn", "ಕನ್ನಡ (Kannada)"],
  ["ml", "മലയാളം (Malayalam)"],
  ["pa", "ਪੰਜਾਬੀ (Punjabi)"],
  ["ur", "اردو (Urdu)"],
  ["es", "Español"],
  ["fr", "Français"],
  ["de", "Deutsch"],
  ["ar", "العربية"],
  ["zh", "中文"],
  ["ja", "日本語"],
];

const FieldLabel = ({ htmlFor, children }) => (
  <label htmlFor={htmlFor} className="mb-2 block text-sm font-medium text-muted">
    {children}
  </label>
);

export default function ProfileDetails() {
  const { user, updateUser } = useAuth();

  const [form, setForm] = useState({
    fullName: user?.fullName || "",
    email: user?.email || "",
    phone: user?.phone || "",
    country: user?.country || "",
    timezone: user?.timezone || "UTC",
    language: user?.language || "en",
    currency: user?.currency || "USD",
    website: user?.website || "",
    bio: user?.bio || "",
    avatar: user?.avatar || "",
  });
  const [currentPassword, setCurrentPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const emailChanged =
    form.email.trim().toLowerCase() !== String(user?.email || "").toLowerCase();

  const initials = (user?.fullName || "U")
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const set = (key) => (event) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      const payload = {
        fullName: form.fullName,
        phone: form.phone,
        country: form.country,
        timezone: form.timezone,
        language: form.language,
        currency: form.currency,
        website: form.website,
        bio: form.bio,
        avatar: form.avatar,
      };

      if (emailChanged) {
        payload.email = form.email;
        payload.currentPassword = currentPassword;
      }

      const data = await updateProfile(payload);
      updateUser(data.user);
      setCurrentPassword("");
      toast.success(data.message || "Profile updated.");
    } catch (error) {
      toast.error(error.message || "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Identity */}
      <div className="rounded-2xl border border-line bg-surface-1 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-accent/15 text-lg font-bold text-cyan">
            {form.avatar ? (
              <img
                src={form.avatar}
                alt="Your avatar"
                className="h-full w-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            ) : (
              initials
            )}
          </span>

          <div className="min-w-0 flex-1">
            <Input
              name="avatar"
              label="Avatar image URL"
              placeholder="https://example.com/photo.png"
              value={form.avatar}
              onChange={set("avatar")}
              icon={ImageIcon}
              helperText="Paste a public image URL (https://…) or a data:image URL."
            />
          </div>
        </div>
      </div>

      {/* Editable details */}
      <div className="rounded-2xl border border-line bg-surface-1 p-5">
        <h3 className="text-base font-semibold text-ink">Personal details</h3>
        <p className="mt-1 text-xs text-muted">
          Keep this up to date so receipts and reports are addressed correctly.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Input
            name="fullName"
            label="Full name"
            value={form.fullName}
            onChange={set("fullName")}
            icon={UserRound}
            autoComplete="name"
            required
          />

          <Input
            type="email"
            name="email"
            label="Email"
            value={form.email}
            onChange={set("email")}
            icon={Mail}
            autoComplete="email"
            required
          />

          {emailChanged && (
            <div className="sm:col-span-2">
              <Input
                type="password"
                name="currentPassword"
                label="Current password"
                placeholder="Confirm with your password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                helperText="Required to change your email. You will need to verify the new address."
                required
              />
            </div>
          )}

          <Input
            type="tel"
            name="phone"
            label="Phone"
            value={form.phone}
            onChange={set("phone")}
            icon={Phone}
            autoComplete="tel"
          />

          <Input
            name="country"
            label="Country"
            value={form.country}
            onChange={set("country")}
            icon={MapPin}
            autoComplete="country-name"
          />

          <Input
            name="website"
            label="Website"
            placeholder="https://…"
            value={form.website}
            onChange={set("website")}
            icon={Globe2}
          />

          <div>
            <FieldLabel htmlFor="profile-timezone">
              <span className="inline-flex items-center gap-1.5">
                <Clock size={14} /> Timezone
              </span>
            </FieldLabel>
            <select
              id="profile-timezone"
              value={form.timezone}
              onChange={set("timezone")}
              className={fieldClass}
            >
              {[...new Set([form.timezone, ...TIMEZONES])].filter(Boolean).map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>
          </div>

          <div>
            <FieldLabel htmlFor="profile-language">
              <span className="inline-flex items-center gap-1.5">
                <Languages size={14} /> Language
              </span>
            </FieldLabel>
            <select
              id="profile-language"
              value={form.language}
              onChange={set("language")}
              className={fieldClass}
            >
              {LANGUAGES.map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <FieldLabel htmlFor="profile-currency">
              <span className="inline-flex items-center gap-1.5">
                <Coins size={14} /> Preferred currency
              </span>
            </FieldLabel>
            <select
              id="profile-currency"
              value={form.currency}
              onChange={set("currency")}
              className={fieldClass}
            >
              <option value="USD">$ USD · US Dollar</option>
              <option value="INR">₹ INR · Indian Rupee</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <FieldLabel htmlFor="profile-bio">Bio</FieldLabel>
            <textarea
              id="profile-bio"
              value={form.bio}
              onChange={set("bio")}
              rows={4}
              maxLength={600}
              placeholder="Tell us a little about yourself…"
              className={fieldAreaClass}
            />
            <p className="mt-1 text-right text-[11px] text-faint">
              {form.bio.length}/600
            </p>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
