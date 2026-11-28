
export const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api";

export async function apiRequest(endpoint, method = "GET", body = null) {
  const token = sessionStorage.getItem("chatpro_token");

  const headers = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const options = { method, headers };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const res = await fetch(
    `${API_URL.replace(/\/+$/, "")}/${endpoint.replace(/^\/+/, "")}`,
    options
  );

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || "Kuch galat hua.");
  }

  return data;
}

export async function uploadFile(file) {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_URL}/upload`, {
    method: "POST",
    body: formData,
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || "File upload fail ho gaya.");
  }

  return data;
}
