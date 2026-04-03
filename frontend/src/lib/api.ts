import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
});

// Projects
export const getProjects = () => api.get("/projects/").then((r) => r.data);
export const createProject = (data: { name: string; github_owner: string; github_repo: string; description?: string }) =>
  api.post("/projects/", data).then((r) => r.data);
export const getProject = (id: number) => api.get(`/projects/${id}`).then((r) => r.data);
export const syncProject = (id: number) => api.post(`/projects/${id}/sync`).then((r) => r.data);
export const getProjectInsights = (id: number) => api.get(`/projects/${id}/insights`).then((r) => r.data);
export const getProjectRisks = (id: number) => api.get(`/projects/${id}/risks`).then((r) => r.data);
export const deleteProject = (id: number) => api.delete(`/projects/${id}`).then((r) => r.data);
export const chatWithProject = (id: number, message: string, history: object[]) =>
  api.post(`/projects/${id}/chat`, { message, history }).then((r) => r.data);
export const forecastProject = (id: number, data: object) =>
  api.post(`/projects/${id}/forecast`, data).then((r) => r.data);

// Dashboard
export const getDashboardOverview = () => api.get("/dashboard/overview").then((r) => r.data);

// Meetings
export const getMeetings = () => api.get("/meetings/").then((r) => r.data);
export const analyzeMeeting = (data: { title: string; transcript: string; project_id?: number }) =>
  api.post("/meetings/", data).then((r) => r.data);
export const getMeeting = (id: number) => api.get(`/meetings/${id}`).then((r) => r.data);
export const deleteMeeting = (id: number) => api.delete(`/meetings/${id}`).then((r) => r.data);

// Reports
export const getReports = () => api.get("/reports/").then((r) => r.data);
export const generateReport = (data: { project_ids: number[]; report_type: string }) =>
  api.post("/reports/generate", data).then((r) => r.data);
export const getReport = (id: number) => api.get(`/reports/${id}`).then((r) => r.data);

export default api;
