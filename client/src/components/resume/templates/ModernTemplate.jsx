export default function ModernTemplate({ resumeData }) {
  const info = resumeData.personalInfo;

  return (
    <div className="mx-auto min-h-[900px] max-w-[700px] rounded-xl bg-white p-10 text-black shadow-2xl">

      {/* Header */}
      <div className="border-b-4 border-blue-600 pb-5">
        <h1 className="text-4xl font-bold">
          {info.fullName || "Your Name"}
        </h1>

        <p className="mt-2 text-xl font-semibold text-blue-700">
          {resumeData.jobTitle || "Professional Title"}
        </p>

        <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
          <span>{info.email || "example@gmail.com"}</span>
          <span>{info.phone || "+91 XXXXX XXXXX"}</span>
          <span>{info.address || "City, State"}</span>
        </div>

        {(info.linkedin || info.github || info.portfolio) && (
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-blue-700">
            {info.linkedin && <span>{info.linkedin}</span>}
            {info.github && <span>{info.github}</span>}
            {info.portfolio && <span>{info.portfolio}</span>}
          </div>
        )}
      </div>

      {/* Summary */}
      <section className="mt-8">
        <h2 className="mb-3 border-l-4 border-blue-600 pl-3 text-xl font-bold">
          Professional Summary
        </h2>

        <p className="leading-7 text-gray-700">
          {resumeData.summary ||
            "Your professional summary will appear here."}
        </p>
      </section>

      {/* Experience */}
      <section className="mt-8">
        <h2 className="mb-3 border-l-4 border-blue-600 pl-3 text-xl font-bold">
          Experience
        </h2>

        {resumeData.experience.length === 0 ? (
          <p className="text-gray-500">
            No experience added.
          </p>
        ) : (
          resumeData.experience.map((exp, index) => (
            <div key={index} className="mb-5">
              <div className="flex justify-between">
                <h3 className="font-semibold text-lg">
                  {exp.role}
                </h3>

                <span className="text-sm text-gray-500">
                  {exp.duration}
                </span>
              </div>

              <p className="font-medium text-blue-700">
                {exp.company}
              </p>

              <p className="mt-2 whitespace-pre-line text-gray-700">
                {exp.description}
              </p>
            </div>
          ))
        )}
      </section>

      {/* Skills */}
      <section className="mt-8">
        <h2 className="mb-3 border-l-4 border-blue-600 pl-3 text-xl font-bold">
          Skills
        </h2>

        <div className="flex flex-wrap gap-2">
          {resumeData.skills.map((skill, index) => (
            <span
              key={index}
              className="rounded-full bg-blue-100 px-3 py-1 text-sm text-blue-800"
            >
              {skill}
            </span>
          ))}
        </div>
      </section>

      {/* Education */}
      <section className="mt-8">
        <h2 className="mb-3 border-l-4 border-blue-600 pl-3 text-xl font-bold">
          Education
        </h2>

        {resumeData.education.map((edu, index) => (
          <div key={index} className="mb-4">
            <h3 className="font-semibold">
              {edu.degree}
            </h3>

            <p>{edu.institute}</p>

            <p className="text-sm text-gray-500">
              {edu.year}
              {edu.cgpa && ` • CGPA: ${edu.cgpa}`}
            </p>
          </div>
        ))}
      </section>

      {/* Projects */}
      <section className="mt-8">
        <h2 className="mb-3 border-l-4 border-blue-600 pl-3 text-xl font-bold">
          Projects
        </h2>

        {resumeData.projects.map((project, index) => (
          <div key={index} className="mb-5">
            <h3 className="font-semibold text-lg">
              {project.title}
            </h3>

            <p className="text-blue-700">
              {project.technologies}
            </p>

            <p className="mt-2 whitespace-pre-line text-gray-700">
              {project.description}
            </p>

            {project.github && (
              <p className="text-sm text-blue-700">
                GitHub: {project.github}
              </p>
            )}

            {project.live && (
              <p className="text-sm text-blue-700">
                Live: {project.live}
              </p>
            )}
          </div>
        ))}
      </section>

      {/* Certifications */}
      <section className="mt-8">
        <h2 className="mb-3 border-l-4 border-blue-600 pl-3 text-xl font-bold">
          Certifications
        </h2>

        {resumeData.certifications.map((cert, index) => (
          <p key={index} className="mb-2">
            • {cert}
          </p>
        ))}
      </section>

    </div>
  );
}