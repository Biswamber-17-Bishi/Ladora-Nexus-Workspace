import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";

import Button from "../ui/Button";
import { fieldClass } from "../../styles/fieldClasses";

export default function CertificationsSection({
  resumeData,
  setResumeData,
}) {
  const [certificate, setCertificate] = useState("");

  const addCertificate = () => {
    const value = certificate.trim();

    if (!value) {
      toast.error("Enter a certification.");
      return;
    }

    if (resumeData.certifications.includes(value)) {
      toast.error("Certification already added.");
      return;
    }

    setResumeData((prev) => ({
      ...prev,
      certifications: [...prev.certifications, value],
    }));

    setCertificate("");
  };

  const removeCertificate = (index) => {
    setResumeData((prev) => ({
      ...prev,
      certifications: prev.certifications.filter(
        (_, i) => i !== index
      ),
    }));
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-ink">
          Certifications
        </h2>
      </div>

      <div className="flex gap-3">
        <input
          className={fieldClass}
          placeholder="AWS Certified Cloud Practitioner"
          value={certificate}
          onChange={(e) => setCertificate(e.target.value)}
        />

        <Button
          plain
          size="icon"
          onClick={addCertificate}
          aria-label="Add certification"
          className="h-11 w-11 shrink-0"
        >
          <Plus size={18} />
        </Button>
      </div>

      <div className="space-y-3">
        {resumeData.certifications.map((cert, index) => (
          <div
            key={index}
            className="flex items-center justify-between rounded-xl border border-line bg-surface-2 px-4 py-3 text-ink"
          >
            <span>{cert}</span>

            <Button
              plain
              size="icon"
              variant="dangerGhost"
              onClick={() => removeCertificate(index)}
              aria-label={`Remove ${cert}`}
            >
              <Trash2 size={18} />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}