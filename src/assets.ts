// Vite serves the public directory under the configured base (e.g. /hose-lays/),
// so public assets must be resolved at runtime instead of hardcoded from "/".
export const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`;
