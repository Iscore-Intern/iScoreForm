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
  (error) => {
    // Normalize errors into a consistent string
    let errorMessage = 'An unexpected error occurred';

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

    return Promise.reject(new Error(errorMessage));
  }
);

export default axiosClient;
