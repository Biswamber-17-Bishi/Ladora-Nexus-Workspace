import BASE_URL from "./api";

const API_URL = `${BASE_URL}/chat`;

const getToken = () => localStorage.getItem("token");

const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}`,
});

// Get all chats
export const getChats = async () => {
  const res = await fetch(API_URL, {
    headers: getHeaders(),
  });

  return await res.json();
};

// Get one chat
export const getChat = async (id) => {
  const res = await fetch(`${API_URL}/${id}`, {
    headers: getHeaders(),
  });

  return await res.json();
};

// Create new chat
export const createChat = async () => {
  const res = await fetch(`${API_URL}/new`, {
    method: "POST",
    headers: getHeaders(),
  });

  return await res.json();
};

// Send message
export const sendMessage = async (chatId, message) => {
  const res = await fetch(`${API_URL}/${chatId}/message`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ message }),
  });

  return await res.json();
};

// Delete chat
export const deleteChat = async (chatId) => {
  const res = await fetch(`${API_URL}/${chatId}`, {
    method: "DELETE",
    headers: getHeaders(),
  });

  return await res.json();
};