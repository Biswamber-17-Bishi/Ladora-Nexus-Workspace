import ModernTemplate from "./templates/ModernTemplate";
import ProfessionalTemplate from "./templates/ProfessionalTemplate";
import MinimalTemplate from "./templates/MinimalTemplate";
import CreativeTemplate from "./templates/CreativeTemplate";
import ExecutiveTemplate from "./templates/ExecutiveTemplate";

export default function ResumePreview({ resumeData, showHeading = true }) {
  const template = resumeData.template || "modern";

  const renderTemplate = () => {
    switch (template) {
      case "professional":
        return <ProfessionalTemplate resumeData={resumeData} />;

      case "minimal":
        return <MinimalTemplate resumeData={resumeData} />;

      case "creative":
        return <CreativeTemplate resumeData={resumeData} />;

      case "executive":
        return <ExecutiveTemplate resumeData={resumeData} />;

      case "modern":
      default:
        return <ModernTemplate resumeData={resumeData} />;
    }
  };

  return (
    <div>
      {showHeading && (
        <h2 className="mb-6 text-xl font-semibold text-ink">
          Live Resume Preview
        </h2>
      )}

      <div className="resume-paper text-black">{renderTemplate()}</div>
    </div>
  );
}