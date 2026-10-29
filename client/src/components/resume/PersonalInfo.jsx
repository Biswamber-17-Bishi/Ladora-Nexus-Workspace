import { fieldClass } from "../../styles/fieldClasses";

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

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-semibold text-ink">
        Personal Information
      </h2>

      {/* Full Name */}
      <div>
        <label className="mb-2 block text-sm text-muted">
          Full Name
        </label>
        <input
          type="text"
          name="fullName"
          value={resumeData.personalInfo.fullName}
          onChange={handleChange}
          placeholder="John Doe"
          className={fieldClass}
        />
      </div>

      {/* Email */}
      <div>
        <label className="mb-2 block text-sm text-muted">
          Email
        </label>
        <input
          type="email"
          name="email"
          value={resumeData.personalInfo.email}
          onChange={handleChange}
          placeholder="john@example.com"
          className={fieldClass}
        />
      </div>

      {/* Phone */}
      <div>
        <label className="mb-2 block text-sm text-muted">
          Phone
        </label>
        <input
          type="text"
          name="phone"
          value={resumeData.personalInfo.phone}
          onChange={handleChange}
          placeholder="+91 9876543210"
          className={fieldClass}
        />
      </div>

      {/* Address */}
      <div>
        <label className="mb-2 block text-sm text-muted">
          Address
        </label>
        <input
          type="text"
          name="address"
          value={resumeData.personalInfo.address}
          onChange={handleChange}
          placeholder="Bhubaneswar, Odisha"
          className={fieldClass}
        />
      </div>

      {/* LinkedIn */}
      <div>
        <label className="mb-2 block text-sm text-muted">
          LinkedIn
        </label>
        <input
          type="text"
          name="linkedin"
          value={resumeData.personalInfo.linkedin}
          onChange={handleChange}
          placeholder="linkedin.com/in/username"
          className={fieldClass}
        />
      </div>

      {/* GitHub */}
      <div>
        <label className="mb-2 block text-sm text-muted">
          GitHub
        </label>
        <input
          type="text"
          name="github"
          value={resumeData.personalInfo.github}
          onChange={handleChange}
          placeholder="github.com/username"
          className={fieldClass}
        />
      </div>
    </div>
  );
}