import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";

export default function CertificationsSection({
  resumeData,
  setResumeData,
}) {
  const [certificate, setCertificate] = useState("");

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500";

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
        <h2 className="text-2xl font-bold text-white">
          Certifications
        </h2>
      </div>

      <div className="flex gap-3">
        <input
          className={inputClass}
          placeholder="AWS Certified Cloud Practitioner"
          value={certificate}
          onChange={(e) => setCertificate(e.target.value)}
        />

        <button
          onClick={addCertificate}
          className="rounded-xl bg-green-600 px-5 text-white hover:bg-green-700"
        >
          <Plus size={18} />
        </button>
      </div>

      <div className="space-y-3">
        {resumeData.certifications.map((cert, index) => (
          <div
            key={index}
            className="flex items-center justify-between rounded-xl bg-slate-800 px-4 py-3 text-white"
          >
            <span>{cert}</span>

            <button
              onClick={() => removeCertificate(index)}
              className="text-red-500 hover:text-red-600"
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}