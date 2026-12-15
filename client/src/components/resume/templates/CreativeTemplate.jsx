export default function CreativeTemplate({ resumeData }) {
  const info = resumeData.personalInfo;

  return (
    <div className="mx-auto max-w-[850px] overflow-hidden rounded-2xl bg-white shadow-2xl">

      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 p-10 text-white">

        <h1 className="text-5xl font-extrabold">
          {info.fullName || "Your Name"}
        </h1>

        <p className="mt-2 text-xl">
          {resumeData.jobTitle || "Professional Title"}
        </p>

        <div className="mt-5 flex flex-wrap gap-5 text-sm">
          <span>{info.email || "example@gmail.com"}</span>
          <span>{info.phone || "+91 XXXXX XXXXX"}</span>
          <span>{info.address || "City, State"}</span>
        </div>

        {(info.linkedin || info.github || info.portfolio) && (
          <div className="mt-3 flex flex-wrap gap-5 text-sm">

            {info.linkedin && <span>{info.linkedin}</span>}
            {info.github && <span>{info.github}</span>}
            {info.portfolio && <span>{info.portfolio}</span>}

          </div>
        )}

      </div>

      {/* Body */}
      <div className="grid grid-cols-3 gap-8 p-8">

        {/* Left */}
        <div className="col-span-1">

          {/* Skills */}
          <section className="mb-8">

            <h2 className="mb-4 text-xl font-bold text-purple-700">
              Skills
            </h2>

            {resumeData.skills.length === 0 ? (
              <p className="text-gray-500">
                No skills added.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">

                {resumeData.skills.map((skill, index) => (
                  <span
                    key={index}
                    className="rounded-full bg-purple-100 px-3 py-2 text-sm font-medium text-purple-700"
                  >
                    {skill}
                  </span>
                ))}

              </div>
            )}

          </section>

          {/* Certifications */}

          <section>

            <h2 className="mb-4 text-xl font-bold text-purple-700">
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
                    className="rounded-lg bg-gray-100 p-3"
                  >
                    {cert}
                  </li>
                ))}

              </ul>
            )}

          </section>

        </div>

        {/* Right */}

        <div className="col-span-2">

          {/* Summary */}

          <section className="mb-8">

            <h2 className="mb-4 text-2xl font-bold text-purple-700">
              About Me
            </h2>

            <p className="leading-7 text-gray-700">
              {resumeData.summary ||
                "Your professional summary will appear here."}
            </p>

          </section>

          {/* Experience */}

          <section className="mb-8">

            <h2 className="mb-4 text-2xl font-bold text-purple-700">
              Experience
            </h2>

            {resumeData.experience.length === 0 ? (
              <p className="text-gray-500">
                No experience added.
              </p>
            ) : (
              resumeData.experience.map((exp, index) => (
                <div
                  key={index}
                  className="mb-5 rounded-xl border-l-4 border-purple-600 bg-gray-50 p-5"
                >

                  <div className="flex justify-between">

                    <h3 className="text-lg font-bold">
                      {exp.role}
                    </h3>

                    <span className="text-sm text-gray-500">
                      {exp.duration}
                    </span>

                  </div>

                  <p className="font-semibold text-purple-700">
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

            <h2 className="mb-4 text-2xl font-bold text-purple-700">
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
                  className="mb-4 rounded-lg border bg-gray-50 p-4"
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

          {/* Projects */}

          <section>

            <h2 className="mb-4 text-2xl font-bold text-purple-700">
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
                  className="mb-5 rounded-xl bg-gradient-to-r from-purple-50 to-pink-50 p-5"
                >

                  <h3 className="text-lg font-bold">
                    {project.title}
                  </h3>

                  {project.technologies && (
                    <p className="font-medium text-purple-700">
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