export default function ResumePreview({ resumeData }) {
  const info = resumeData.personalInfo;

  return (
    <div>
      <h2 className="mb-6 text-xl font-semibold text-white">
        Live Resume Preview
      </h2>

      <div className="mx-auto min-h-[900px] max-w-[700px] rounded-xl bg-white p-10 text-black shadow-2xl">

        {/* Name */}
        <h1 className="text-4xl font-bold">
          {info.fullName || "Your Name"}
        </h1>

        {/* Job Title */}
        <p className="mt-2 text-lg font-medium text-blue-700">
          {resumeData.jobTitle || "Professional Title"}
        </p>

        {/* Contact */}
        <div className="mt-4 space-y-1 text-sm text-gray-600">
          <p>{info.email || "example@gmail.com"}</p>
          <p>{info.phone || "+91 XXXXX XXXXX"}</p>
          <p>{info.address || "City, State"}</p>
        </div>

        {/* Links */}
        {(info.linkedin || info.github || info.portfolio) && (
          <div className="mt-4 space-y-1 text-sm text-blue-700">
            {info.linkedin && <p>{info.linkedin}</p>}
            {info.github && <p>{info.github}</p>}
            {info.portfolio && <p>{info.portfolio}</p>}
          </div>
        )}

        <hr className="my-6" />

        {/* Summary */}
        <section>
          <h2 className="mb-2 text-xl font-bold">
            Professional Summary
          </h2>

          <p className="leading-7 text-gray-700">
            {resumeData.summary ||
              "Your AI-generated professional summary will appear here."}
          </p>
        </section>

        <hr className="my-6" />

        {/* Experience */}
        <section>
          <h2 className="mb-3 text-xl font-bold">
            Experience
          </h2>

          {resumeData.experience.length === 0 ? (
            <p className="text-gray-500">
              No experience added yet.
            </p>
          ) : (
            resumeData.experience.map((exp, index) => (
              <div key={index} className="mb-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">
                    {exp.role}
                  </h3>

                  <span className="text-sm text-gray-500">
                    {exp.duration}
                  </span>
                </div>

                <p className="font-medium text-blue-700">
                  {exp.company}
                </p>

                <div className="mt-2 whitespace-pre-line text-gray-700">
                  {exp.description}
                </div>
              </div>
            ))
          )}
        </section>

        <hr className="my-6" />

        {/* Skills */}
        <section>
          <h2 className="mb-3 text-xl font-bold">
            Skills
          </h2>

          {resumeData.skills.length === 0 ? (
            <p className="text-gray-500">
              No skills added yet.
            </p>
          ) : (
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
          )}
        </section>

        <hr className="my-6" />

        {/* Education */}
        <section>
          <h2 className="mb-3 text-xl font-bold">
            Education
          </h2>

          {resumeData.education.length === 0 ? (
            <p className="text-gray-500">
              No education added yet.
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

        <hr className="my-6" />

        {/* Projects */}
        <section>
          <h2 className="mb-3 text-xl font-bold">
            Projects
          </h2>

          {resumeData.projects.length === 0 ? (
            <p className="text-gray-500">
              No projects added yet.
            </p>
          ) : (
            resumeData.projects.map((project, index) => (
              <div key={index} className="mb-6">
                <h3 className="font-semibold text-lg">
                  {project.title}
                </h3>

                {project.technologies && (
                  <p className="text-sm text-blue-700">
                    {project.technologies}
                  </p>
                )}

                <div className="mt-2 whitespace-pre-line text-gray-700">
                  {project.description}
                </div>

                {(project.github || project.live) && (
                  <div className="mt-2 space-y-1 text-sm text-blue-700">
                    {project.github && (
                      <p>GitHub: {project.github}</p>
                    )}

                    {project.live && (
                      <p>Live: {project.live}</p>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </section>

        <hr className="my-6" />

        {/* Certifications */}
        <section>
          <h2 className="mb-3 text-xl font-bold">
            Certifications
          </h2>

          {resumeData.certifications.length === 0 ? (
            <p className="text-gray-500">
              No certifications added yet.
            </p>
          ) : (
            resumeData.certifications.map((cert, index) => (
              <p key={index} className="mb-2">
                • {cert}
              </p>
            ))
          )}
        </section>

      </div>
    </div>
  );
}