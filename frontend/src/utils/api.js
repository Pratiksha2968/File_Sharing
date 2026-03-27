import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

export const uploadFile = async (file, onProgress) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/api/files/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => {
      if (onProgress && e.total) {
        onProgress(Math.round((e.loaded * 100) / e.total));
      }
    },
  });
  return response.data;
};

export const fetchFiles = async () => {
  const response = await api.get('/api/files/');
  return response.data;
};

export const fetchFile = async (fileId) => {
  const response = await api.get(`/api/files/${fileId}`);
  return response.data;
};

export const fetchRelatedFiles = async (fileId) => {
  const response = await api.get(`/api/graph/related/${fileId}`);
  return response.data;
};

export const logAccess = async (fileId, userId = 'user_demo') => {
  const response = await api.post('/api/security/access', { file_id: fileId, user_id: userId });
  return response.data;
};

export const fetchSecurityReport = async (fileId) => {
  const response = await api.get(`/api/security/report/${fileId}`);
  return response.data;
};

export const fetchGraphSnapshot = async () => {
  const response = await api.get('/api/graph/snapshot');
  return response.data;
};

export const fetchHealth = async () => {
  const response = await api.get('/api/health');
  return response.data;
};

export const fetchEmailStatus = async () => {
  const response = await api.get('/api/email/status');
  return response.data;
};

export const shareFile = async (fileId, payload) => {
  const response = await api.post(`/api/files/${fileId}/share`, payload);
  return response.data;
};

export const fetchShares = async (fileId) => {
  const response = await api.get(`/api/files/${fileId}/shares`);
  return response.data;
};

export const getDownloadUrl = (fileId, shareId) => {
  return `${API_BASE}/api/files/${fileId}/download?share_id=${encodeURIComponent(shareId)}`;
};
