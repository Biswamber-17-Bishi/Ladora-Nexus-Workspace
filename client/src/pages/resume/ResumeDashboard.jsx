import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

const API = "http://localhost:5000/api";

export default function ResumeDashboard() {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("token");

  const fetchResumes = async () => {
    try {
      const { data } = await axios.get(`${API}/resume`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setResumes(data.resumes || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this resume?")) return;

    try {
      await axios.delete(`${API}/resume/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      fetchResumes();
    } catch (error) {
      console.error(error);
      alert("Unable to delete resume.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold">Resume Builder</h1>
            <p className="text-gray-500">
              Create and manage your resumes.
            </p>
          </div>

          <Link
            to="/resume/create"
            className="rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700"
          >
            + Create Resume
          </Link>
        </div>

        {loading ? (
          <div className="text-center py-16 text-gray-500">
            Loading...
          </div>
        ) : resumes.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center shadow">
            <h2 className="text-2xl font-semibold">
              No resumes found
            </h2>

            <p className="mt-3 text-gray-500">
              Click "Create Resume" to get started.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {resumes.map((resume) => (
              <div
                key={resume._id}
                className="rounded-xl bg-white p-6 shadow transition hover:shadow-lg"
              >
                <h2 className="text-2xl font-bold">
                  {resume.personalInfo?.fullName || "Untitled Resume"}
                </h2>

                <p className="mt-2 text-gray-500">
                  {resume.personalInfo?.email}
                </p>

                <p className="mt-1 text-gray-500">
                  Template: {resume.template}
                </p>

                <div className="mt-6 flex flex-wrap gap-2">
                  <Link
                    to={`/resume/preview/${resume._id}`}
                    className="rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700"
                  >
                    Preview
                  </Link>

                  <Link
                    to={`/resume/edit/${resume._id}`}
                    className="rounded bg-yellow-500 px-4 py-2 text-white hover:bg-yellow-600"
                  >
                    Edit
                  </Link>

                  <a
                    href={`${API}/resume/download/${resume._id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                  >
                    Download
                  </a>

                  <button
                    onClick={() => handleDelete(resume._id)}
                    className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}