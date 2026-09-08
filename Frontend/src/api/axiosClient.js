import axios from 'axios';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  timeout: 10000,
});

// Response interceptor to unwrap { success, data, message } wrapper
axiosClient.interceptors.response.use(
  (response) => {
    // If the backend returns our standard success shape, just pass the data through
    if (response.data && response.data.success !== undefined) {
      return response.data.data;
    }
    return response.data;
  },
  async (error) => {
    // Normalize errors into a consistent string
    let errorMessage = 'An unexpected error occurred';

    // A failed blob request (file download) carries its JSON error inside the
    // Blob, so read it back before falling through to the usual handling.
    if (error.response?.data instanceof Blob && error.response.data.type.includes('json')) {
      try {
        error.response.data = JSON.parse(await error.response.data.text());
      } catch {
        // Leave the blob in place; the generic message below still applies.
      }
    }

    if (error.response?.data) {
      const { message, errors } = error.response.data;
      if (errors && errors.length > 0) {
        // If there are validation errors, combine them
        errorMessage = `${message}: ${errors.join(', ')}`;
      } else if (message) {
        errorMessage = message;
      }
    } else if (error.message) {
      errorMessage = error.message;
    }

    // Keep the status alongside the message: matching on the message text would
    // break as soon as the API answers in another language.
    const normalized = new Error(errorMessage);
    normalized.status = error.response?.status;
    return Promise.reject(normalized);
  }
);

export default axiosClient;
