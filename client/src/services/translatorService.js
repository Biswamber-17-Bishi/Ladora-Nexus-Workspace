import BASE_URL from "./api";

const API_URL = `${BASE_URL}/translator`;

const getToken = () => localStorage.getItem("token");

const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}`,
});

// Translate Text
export const translate = async (data) => {
  const res = await fetch(`${API_URL}/translate`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(data),
  });

  return await res.json();
};

// Get Translation History
export const getHistory = async () => {
  const res = await fetch(`${API_URL}/history`, {
    headers: getHeaders(),
  });

  return await res.json();
};

// Delete Translation
export const deleteTranslation = async (id) => {
  const res = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });

  return await res.json();
};

export default {
  translate,
  getHistory,
  deleteTranslation,
};