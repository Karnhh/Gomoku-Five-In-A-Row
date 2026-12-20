/** Deployed API origin, with a local default for development and tests. */
export const API = (import.meta.env?.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');
