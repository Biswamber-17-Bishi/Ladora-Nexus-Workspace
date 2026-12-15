import { fieldClass } from "../../styles/fieldClasses";

const fields = [
  {
    name: "fullName",
    label: "Full Name",
    type: "text",
    placeholder: "John Doe",
    autoComplete: "name",
  },
  {
    name: "email",
    label: "Email",
    type: "email",
    placeholder: "john@example.com",
    autoComplete: "email",
  },
  {
    name: "phone",
    label: "Phone",
    type: "tel",
    placeholder: "+91 9876543210",
    autoComplete: "tel",
  },
  {
    name: "address",
    label: "Address",
    type: "text",
    placeholder: "Bhubaneswar, Odisha",
    autoComplete: "street-address",
  },
  {
    name: "linkedin",
    label: "LinkedIn",
    type: "url",
    placeholder: "linkedin.com/in/username",
  },
  {
    name: "github",
    label: "GitHub",
    type: "url",
    placeholder: "github.com/username",
  },
];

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

      {fields.map((field) => {
        const id = `personal-${field.name}`;

        return (
          <div key={field.name}>
            <label
              htmlFor={id}
              className="mb-2 block text-sm text-muted"
            >
              {field.label}
            </label>

            <input
              id={id}
              type={field.type}
              name={field.name}
              value={resumeData.personalInfo[field.name] || ""}
              onChange={handleChange}
              placeholder={field.placeholder}
              autoComplete={field.autoComplete}
              className={fieldClass}
            />
          </div>
        );
      })}
    </div>
  );
}
