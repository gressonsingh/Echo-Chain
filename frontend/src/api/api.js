import axios from "axios";

// In dev, CRA's "proxy" field in package.json forwards /api to
// http://localhost:5000, so relative paths work without CORS setup.
const api = axios.create({
  baseURL: "/api"
});

export const getSummary = () => api.get("/analytics/summary").then((r) => r.data);
export const getCircularityScores = () => api.get("/analytics/circularity").then((r) => r.data);
export const getCircularityDetail = (sku) =>
  api.get(`/analytics/circularity/${sku}`).then((r) => r.data);
export const getListings = (params) => api.get("/listings", { params }).then((r) => r.data);
export const getProducts = () => api.get("/products").then((r) => r.data);
export const refreshPipeline = () => api.post("/analytics/refresh").then((r) => r.data);

export default api;
