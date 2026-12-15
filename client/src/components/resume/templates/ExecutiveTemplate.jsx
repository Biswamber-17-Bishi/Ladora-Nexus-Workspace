export default function ExecutiveTemplate({ resumeData }) {
  const info = resumeData.personalInfo;

  return (
    <div className="mx-auto min-h-[900px] max-w-[850px] overflow-hidden rounded-xl bg-white shadow-2xl">

      {/* Header */}
      <div className="bg-slate-900 px-10 py-8 text-white">

        <h1 className="text-4xl font-bold tracking-wide">
          {info.fullName || "Your Name"}
        </h1>

        <p className="mt-2 text-lg text-yellow-400">
          {resumeData.jobTitle || "Executive Professional"}
        </p>

        <div className="mt-5 flex flex-wrap gap-5 text-sm text-gray-300">
          <span>{info.email || "example@gmail.com"}</span>
          <span>{info.phone || "+91 XXXXX XXXXX"}</span>
          <span>{info.address || "City, State"}</span>
        </div>

        {(info.linkedin || info.github || info.portfolio) && (
          <div className="mt-3 flex flex-wrap gap-5 text-sm text-yellow-300">
            {info.linkedin && <span>{info.linkedin}</span>}
            {info.github && <span>{info.github}</span>}
            {info.portfolio && <span>{info.portfolio}</span>}
          </div>
        )}

      </div>

      <div className="grid grid-cols-3">

        {/* Sidebar */}

        <div className="bg-gray-100 p-8">

          <section className="mb-8">

            <h2 className="mb-4 border-b-2 border-yellow-500 pb-2 text-xl font-bold">
              Skills
            </h2>

            {resumeData.skills.length === 0 ? (
              <p className="text-gray-500">
                No skills added.
              </p>
            ) : (
              <div className="space-y-2">

                {resumeData.skills.map((skill, index) => (
                  <div
                    key={index}
                    className="rounded border border-yellow-500 px-3 py-2 text-sm"
                  >
                    {skill}
                  </div>
                ))}

              </div>
            )}

          </section>

          <section>

            <h2 className="mb-4 border-b-2 border-yellow-500 pb-2 text-xl font-bold">
              Certifications
            </h2>

            {resumeData.certifications.length === 0 ? (
              <p className="text-gray-500">
                No certifications.
              </p>
            ) : (
              <ul className="space-y-2">

                {resumeData.certifications.map((cert, index) => (
                  <li
                    key={index}
                    className="rounded bg-white p-3 shadow"
                  >
                    {cert}
                  </li>
                ))}

              </ul>
            )}

          </section>

        </div>

        {/* Main */}

        <div className="col-span-2 p-8">

          <section className="mb-8">

            <h2 className="mb-4 border-b-2 border-yellow-500 pb-2 text-2xl font-bold">
              Executive Summary
            </h2>

            <p className="leading-7 text-gray-700">
              {resumeData.summary ||
                "Professional executive summary appears here."}
            </p>

          </section>

          <section className="mb-8">

            <h2 className="mb-4 border-b-2 border-yellow-500 pb-2 text-2xl font-bold">
              Professional Experience
            </h2>

            {resumeData.experience.length === 0 ? (
              <p className="text-gray-500">
                No experience added.
              </p>
            ) : (
              resumeData.experience.map((exp, index) => (
                <div
                  key={index}
                  className="mb-6 border-l-4 border-yellow-500 pl-5"
                >

                  <div className="flex justify-between">

                    <h3 className="text-lg font-bold">
                      {exp.role}
                    </h3>

                    <span className="text-sm text-gray-500">
                      {exp.duration}
                    </span>

                  </div>

                  <p className="font-semibold text-yellow-700">
                    {exp.company}
                  </p>

                  <p className="mt-2 whitespace-pre-line text-gray-700">
                    {exp.description}
                  </p>

                </div>
              ))
            )}

          </section>

          <section className="mb-8">

            <h2 className="mb-4 border-b-2 border-yellow-500 pb-2 text-2xl font-bold">
              Education
            </h2>

            {resumeData.education.length === 0 ? (
              <p className="text-gray-500">
                No education added.
              </p>
            ) : (
              resumeData.education.map((edu, index) => (
                <div
                  key={index}
                  className="mb-5"
                >

                  <h3 className="font-bold">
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

          <section>

            <h2 className="mb-4 border-b-2 border-yellow-500 pb-2 text-2xl font-bold">
              Projects
            </h2>

            {resumeData.projects.length === 0 ? (
              <p className="text-gray-500">
                No projects added.
              </p>
            ) : (
              resumeData.projects.map((project, index) => (
                <div
                  key={index}
                  className="mb-6 rounded-lg border border-gray-200 p-5"
                >

                  <h3 className="text-lg font-bold">
                    {project.title}
                  </h3>

                  {project.technologies && (
                    <p className="font-medium text-yellow-700">
                      {project.technologies}
                    </p>
                  )}

                  <p className="mt-2 whitespace-pre-line text-gray-700">
                    {project.description}
                  </p>

                  {project.github && (
                    <p className="mt-2 text-sm text-blue-600">
                      GitHub: {project.github}
                    </p>
                  )}

                  {project.live && (
                    <p className="text-sm text-blue-600">
                      Live: {project.live}
                    </p>
                  )}

                </div>
              ))
            )}

          </section>

        </div>

      </div>

    </div>
  );
}