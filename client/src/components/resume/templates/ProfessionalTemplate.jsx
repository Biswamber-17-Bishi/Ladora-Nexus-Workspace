export default function ProfessionalTemplate({ resumeData }) {
  const info = resumeData?.personalInfo || {};

  // Always guarantee arrays before using .length or .map()
  const experiences = Array.isArray(resumeData?.experience)
    ? resumeData.experience
    : [];

  const skills = Array.isArray(resumeData?.skills)
    ? resumeData.skills
    : [];

  const certifications = Array.isArray(resumeData?.certifications)
    ? resumeData.certifications
    : [];

  const education = Array.isArray(resumeData?.education)
    ? resumeData.education
    : [];

  const projects = Array.isArray(resumeData?.projects)
    ? resumeData.projects
    : [];

  return (
    <div className="mx-auto flex min-h-[900px] max-w-[850px] overflow-hidden rounded-xl bg-white shadow-2xl">

      {/* Left Sidebar */}
      <div className="w-1/3 bg-slate-800 p-6 text-white">

        <h1 className="text-3xl font-bold">
          {info.fullName || "Your Name"}
        </h1>

        <p className="mt-2 text-sm text-slate-300">
          {resumeData?.jobTitle || "Professional Title"}
        </p>

        <hr className="my-6 border-slate-600" />

        {/* Contact */}
        <h2 className="mb-3 text-lg font-semibold">
          Contact
        </h2>

        <div className="space-y-2 text-sm text-slate-300">
          <p>{info.email || "example@gmail.com"}</p>
          <p>{info.phone || "+91 XXXXX XXXXX"}</p>
          <p>{info.address || "City, State"}</p>

          {info.linkedin && <p>{info.linkedin}</p>}
          {info.github && <p>{info.github}</p>}
          {info.portfolio && <p>{info.portfolio}</p>}
        </div>

        <hr className="my-6 border-slate-600" />

        {/* Skills */}
        <h2 className="mb-3 text-lg font-semibold">
          Skills
        </h2>

        {skills.length === 0 ? (
          <p className="text-sm text-slate-400">
            No skills added.
          </p>
        ) : (
          <div className="space-y-2">
            {skills.map((skill, index) => (
              <div
                key={index}
                className="rounded bg-slate-700 px-3 py-2 text-sm"
              >
                {skill}
              </div>
            ))}
          </div>
        )}

        <hr className="my-6 border-slate-600" />

        {/* Certifications */}
        <h2 className="mb-3 text-lg font-semibold">
          Certifications
        </h2>

        {certifications.length === 0 ? (
          <p className="text-sm text-slate-400">
            No certifications.
          </p>
        ) : (
          <ul className="list-disc space-y-2 pl-5 text-sm">
            {certifications.map((cert, index) => (
              <li key={index}>{cert}</li>
            ))}
          </ul>
        )}

      </div>

      {/* Right Content */}
      <div className="w-2/3 p-8">

        {/* Summary */}
        <section className="mb-8">
          <h2 className="mb-3 border-b-2 border-slate-800 pb-2 text-xl font-bold">
            Professional Summary
          </h2>

          <p className="leading-7 text-gray-700">
            {resumeData?.summary ||
              "Your professional summary will appear here."}
          </p>
        </section>

        {/* Experience */}
        <section className="mb-8">
          <h2 className="mb-3 border-b-2 border-slate-800 pb-2 text-xl font-bold">
            Experience
          </h2>

          {experiences.length === 0 ? (
            <p className="text-gray-500">
              No experience added.
            </p>
          ) : (
            experiences.map((exp, index) => (
              <div key={index} className="mb-6">

                <div className="flex justify-between gap-4">
                  <h3 className="text-lg font-semibold">
                    {exp?.role || "Job Role"}
                  </h3>

                  <span className="text-sm text-gray-500">
                    {exp?.duration || ""}
                  </span>
                </div>

                {exp?.company && (
                  <p className="font-medium text-blue-700">
                    {exp.company}
                  </p>
                )}

                {exp?.description && (
                  <p className="mt-2 whitespace-pre-line text-gray-700">
                    {exp.description}
                  </p>
                )}

              </div>
            ))
          )}
        </section>

        {/* Education */}
        <section className="mb-8">
          <h2 className="mb-3 border-b-2 border-slate-800 pb-2 text-xl font-bold">
            Education
          </h2>

          {education.length === 0 ? (
            <p className="text-gray-500">
              No education added.
            </p>
          ) : (
            education.map((edu, index) => (
              <div key={index} className="mb-4">

                <h3 className="font-semibold">
                  {edu?.degree || "Degree"}
                </h3>

                {edu?.institute && (
                  <p>{edu.institute}</p>
                )}

                <p className="text-sm text-gray-500">
                  {edu?.year || ""}

                  {edu?.cgpa &&
                    `${edu?.year ? " • " : ""}CGPA: ${edu.cgpa}`}
                </p>

              </div>
            ))
          )}
        </section>

        {/* Projects */}
        <section>
          <h2 className="mb-3 border-b-2 border-slate-800 pb-2 text-xl font-bold">
            Projects
          </h2>

          {projects.length === 0 ? (
            <p className="text-gray-500">
              No projects added.
            </p>
          ) : (
            projects.map((project, index) => (
              <div key={index} className="mb-6">

                <h3 className="text-lg font-semibold">
                  {project?.title || "Project"}
                </h3>

                {project?.technologies && (
                  <p className="text-blue-700">
                    {project.technologies}
                  </p>
                )}

                {project?.description && (
                  <p className="mt-2 whitespace-pre-line text-gray-700">
                    {project.description}
                  </p>
                )}

                {project?.github && (
                  <p className="mt-1 text-sm text-blue-700">
                    GitHub: {project.github}
                  </p>
                )}

                {project?.live && (
                  <p className="text-sm text-blue-700">
                    Live: {project.live}
                  </p>
                )}

              </div>
            ))
          )}
        </section>

      </div>

    </div>
  );
}