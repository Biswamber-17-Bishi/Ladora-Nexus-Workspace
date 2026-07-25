export default function PersonalInfo({ resumeData, setResumeData }) {
  const handleChange = (e) => {
    const { name, value } = e.target;

    setResumeData((prev) => ({
      ...prev,
      personalInfo: {
        ...prev.personalInfo,
        [name]: value,
      },
    }));
  };

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-blue-500";

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold text-white">
        Personal Information
      </h2>

      {/* Full Name */}
      <div>
        <label className="mb-2 block text-sm text-slate-300">
          Full Name
        </label>
        <input
          type="text"
          name="fullName"
          value={resumeData.personalInfo.fullName}
          onChange={handleChange}
          placeholder="John Doe"
          className={inputClass}
        />
      </div>

      {/* Email */}
      <div>
        <label className="mb-2 block text-sm text-slate-300">
          Email
        </label>
        <input
          type="email"
          name="email"
          value={resumeData.personalInfo.email}
          onChange={handleChange}
          placeholder="john@example.com"
          className={inputClass}
        />
      </div>

      {/* Phone */}
      <div>
        <label className="mb-2 block text-sm text-slate-300">
          Phone
        </label>
        <input
          type="text"
          name="phone"
          value={resumeData.personalInfo.phone}
          onChange={handleChange}
          placeholder="+91 9876543210"
          className={inputClass}
        />
      </div>

      {/* Address */}
      <div>
        <label className="mb-2 block text-sm text-slate-300">
          Address
        </label>
        <input
          type="text"
          name="address"
          value={resumeData.personalInfo.address}
          onChange={handleChange}
          placeholder="Bhubaneswar, Odisha"
          className={inputClass}
        />
      </div>

      {/* LinkedIn */}
      <div>
        <label className="mb-2 block text-sm text-slate-300">
          LinkedIn
        </label>
        <input
          type="text"
          name="linkedin"
          value={resumeData.personalInfo.linkedin}
          onChange={handleChange}
          placeholder="linkedin.com/in/username"
          className={inputClass}
        />
      </div>

      {/* GitHub */}
      <div>
        <label className="mb-2 block text-sm text-slate-300">
          GitHub
        </label>
        <input
          type="text"
          name="github"
          value={resumeData.personalInfo.github}
          onChange={handleChange}
          placeholder="github.com/username"
          className={inputClass}
        />
      </div>
    </div>
  );
}