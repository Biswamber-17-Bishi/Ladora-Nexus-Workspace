export default function MinimalTemplate({ resumeData }) {
  const info = resumeData.personalInfo;

  return (
    <div className="mx-auto min-h-[900px] max-w-[800px] bg-white p-10 text-black shadow-xl">

      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-wide">
          {info.fullName || "Your Name"}
        </h1>

        <p className="mt-2 text-lg text-gray-600">
          {resumeData.jobTitle || "Professional Title"}
        </p>

        <div className="mt-3 flex flex-wrap justify-center gap-4 text-sm text-gray-600">
          <span>{info.email || "example@gmail.com"}</span>
          <span>{info.phone || "+91 XXXXX XXXXX"}</span>
          <span>{info.address || "City, State"}</span>
        </div>

        {(info.linkedin || info.github || info.portfolio) && (
          <div className="mt-2 flex flex-wrap justify-center gap-4 text-sm">
            {info.linkedin && (
              <span className="text-gray-700">{info.linkedin}</span>
            )}

            {info.github && (
              <span className="text-gray-700">{info.github}</span>
            )}

            {info.portfolio && (
              <span className="text-gray-700">{info.portfolio}</span>
            )}
          </div>
        )}
      </div>

      <hr className="my-8 border-gray-300" />

      {/* Summary */}
      <section className="mb-8">
        <h2 className="mb-3 text-xl font-bold uppercase tracking-wide">
          Summary
        </h2>

        <p className="leading-7 text-gray-700">
          {resumeData.summary ||
            "Your professional summary will appear here."}
        </p>
      </section>

      {/* Experience */}
      <section className="mb-8">
        <h2 className="mb-3 text-xl font-bold uppercase tracking-wide">
          Experience
        </h2>

        {resumeData.experience.length === 0 ? (
          <p className="text-gray-500">No experience added.</p>
        ) : (
          resumeData.experience.map((exp, index) => (
            <div key={index} className="mb-6">

              <div className="flex justify-between">
                <h3 className="font-semibold">
                  {exp.role}
                </h3>

                <span className="text-sm text-gray-500">
                  {exp.duration}
                </span>
              </div>

              <p className="italic">
                {exp.company}
              </p>

              <p className="mt-2 whitespace-pre-line text-gray-700">
                {exp.description}
              </p>

            </div>
          ))
        )}
      </section>

      {/* Education */}
      <section className="mb-8">
        <h2 className="mb-3 text-xl font-bold uppercase tracking-wide">
          Education
        </h2>

        {resumeData.education.length === 0 ? (
          <p className="text-gray-500">
            No education added.
          </p>
        ) : (
          resumeData.education.map((edu, index) => (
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
          ))
        )}
      </section>

      {/* Skills */}
      <section className="mb-8">
        <h2 className="mb-3 text-xl font-bold uppercase tracking-wide">
          Skills
        </h2>

        {resumeData.skills.length === 0 ? (
          <p className="text-gray-500">
            No skills added.
          </p>
        ) : (
          <p className="leading-8">
            {resumeData.skills.join(" • ")}
          </p>
        )}
      </section>

      {/* Projects */}
      <section className="mb-8">
        <h2 className="mb-3 text-xl font-bold uppercase tracking-wide">
          Projects
        </h2>

        {resumeData.projects.length === 0 ? (
          <p className="text-gray-500">
            No projects added.
          </p>
        ) : (
          resumeData.projects.map((project, index) => (
            <div key={index} className="mb-6">

              <h3 className="font-semibold">
                {project.title}
              </h3>

              {project.technologies && (
                <p className="italic text-gray-600">
                  {project.technologies}
                </p>
              )}

              <p className="mt-2 whitespace-pre-line text-gray-700">
                {project.description}
              </p>

              {project.github && (
                <p className="text-sm">
                  GitHub: {project.github}
                </p>
              )}

              {project.live && (
                <p className="text-sm">
                  Live: {project.live}
                </p>
              )}

            </div>
          ))
        )}
      </section>

      {/* Certifications */}
      <section>
        <h2 className="mb-3 text-xl font-bold uppercase tracking-wide">
          Certifications
        </h2>

        {resumeData.certifications.length === 0 ? (
          <p className="text-gray-500">
            No certifications added.
          </p>
        ) : (
          <ul className="list-disc pl-6">
            {resumeData.certifications.map((cert, index) => (
              <li key={index} className="mb-2">
                {cert}
              </li>
            ))}
          </ul>
        )}
      </section>

    </div>
  );
}