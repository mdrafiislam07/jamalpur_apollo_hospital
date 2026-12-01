// Backend API URL used by the browser (client components). It must end with '/api', for example https://apollo-hospital-api.<you>.workers.dev/api
// Local development: the Worker runs with `npx wrangler dev` on port 8787.
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8787/api').replace(/\/$/, '');