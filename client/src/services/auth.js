const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const handleJsonResponse = async (response) => {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
};

export const signupRequest = async ({ name, email, password }) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        email,
        password,
      }),
    });

    return handleJsonResponse(response);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Unable to reach server. Please make sure backend is running.",
      );
    }

    throw error;
  }
};

export const loginRequest = async ({ email, password }) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
      }),
    });

    return handleJsonResponse(response);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Unable to reach server. Please make sure backend is running.",
      );
    }

    throw error;
  }
};
