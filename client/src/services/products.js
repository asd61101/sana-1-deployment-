const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const handleJsonResponse = async (response) => {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
};

const buildNetworkError = (error) => {
  if (error instanceof TypeError) {
    return new Error(
      "Unable to reach server. Please make sure backend is running.",
    );
  }

  return error;
};

const buildQueryString = (params = {}) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") {
      return;
    }

    searchParams.set(key, String(value));
  });

  const query = searchParams.toString();
  return query ? `?${query}` : "";
};

export const createProductRequest = async (payload) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/products`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const getProductsRequest = async (filters = {}) => {
  try {
    const query = buildQueryString(filters);
    const response = await fetch(`${API_BASE_URL}/api/products${query}`);

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const updateProductRequest = async (id, payload) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/products/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const deleteProductRequest = async (id) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/products/${id}`, {
      method: "DELETE",
    });

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const getTestingLabRequest = async (filters = {}) => {
  try {
    const query = buildQueryString(filters);
    const response = await fetch(`${API_BASE_URL}/api/testing-lab${query}`);

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const createTestingLabRequest = async (payload) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/testing-lab`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const updateTestingLabRequest = async (id, payload) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/testing-lab/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const deleteTestingLabRequest = async (id) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/testing-lab/${id}`, {
      method: "DELETE",
    });

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const getExpensesRequest = async (filters = {}) => {
  try {
    const query = buildQueryString(filters);
    const response = await fetch(`${API_BASE_URL}/api/expenses${query}`);

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const createExpenseRequest = async (payload) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/expenses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const updateExpenseRequest = async (id, payload) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/expenses/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const deleteExpenseRequest = async (id) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/expenses/${id}`, {
      method: "DELETE",
    });

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const getPartnerPaymentsRequest = async (filters = {}) => {
  try {
    const query = buildQueryString(filters);
    const response = await fetch(
      `${API_BASE_URL}/api/partner-payments${query}`,
    );

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const createPartnerPaymentRequest = async (payload) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/partner-payments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const updatePartnerPaymentRequest = async (id, payload) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/partner-payments/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const deletePartnerPaymentRequest = async (id) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/partner-payments/${id}`, {
      method: "DELETE",
    });

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const getShipmentsRequest = async (filters = {}) => {
  try {
    const query = buildQueryString(filters);
    const response = await fetch(`${API_BASE_URL}/api/shipments${query}`);

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const createShipmentRequest = async (payload) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/shipments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const updateShipmentRequest = async (id, payload) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/shipments/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const deleteShipmentRequest = async (id) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/shipments/${id}`, {
      method: "DELETE",
    });

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const getAppConfigRequest = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/app-config`);

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};

export const getDashboardRequest = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/dashboard`);

    return handleJsonResponse(response);
  } catch (error) {
    throw buildNetworkError(error);
  }
};
