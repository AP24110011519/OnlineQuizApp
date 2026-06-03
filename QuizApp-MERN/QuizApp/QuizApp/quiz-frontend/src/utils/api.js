import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});

// Attach token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
}, (error) => Promise.reject(error));

// Handle 401 globally
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  register: (data) => API.post('/auth/register', data),
  login: (data) => API.post('/auth/login', data),
  getMe: () => API.get('/auth/me'),
  updateProfile: (data) => API.put('/auth/profile', data),
  changePassword: (data) => API.put('/auth/change-password', data),
  getStudents: () => API.get('/auth/students'),
};

// Quizzes
export const quizAPI = {
  getAll: (params) => API.get('/quizzes', { params }),
  getById: (id) => API.get(`/quizzes/${id}`),
  create: (data) => API.post('/quizzes', data),
  update: (id, data) => API.put(`/quizzes/${id}`, data),
  delete: (id) => API.delete(`/quizzes/${id}`),
  togglePublish: (id) => API.patch(`/quizzes/${id}/publish`),
  getAttempts: (id) => API.get(`/quizzes/${id}/attempts`),
};

// Questions
export const questionAPI = {
  getByQuiz: (quizId) => API.get(`/questions/quiz/${quizId}`),
  add: (quizId, data) => API.post(`/questions/quiz/${quizId}`, data),
  update: (id, data) => API.put(`/questions/${id}`, data),
  delete: (id) => API.delete(`/questions/${id}`),
};

// Attempts
export const attemptAPI = {
  start: (quizId) => API.post(`/attempts/start/${quizId}`),
  saveAnswer: (attemptId, data) => API.patch(`/attempts/${attemptId}/answer`, data),
  submit: (attemptId, data) => API.post(`/attempts/${attemptId}/submit`, data),
  getResult: (attemptId) => API.get(`/attempts/${attemptId}/result`),
  getMyAttempts: () => API.get('/attempts/my'),
};

// Leaderboard
export const leaderboardAPI = {
  getGlobal: () => API.get('/leaderboard/global'),
  getByQuiz: (quizId) => API.get(`/leaderboard/quiz/${quizId}`),
  getMyRank: (quizId) => API.get(`/leaderboard/quiz/${quizId}/my-rank`),
};

export default API;
