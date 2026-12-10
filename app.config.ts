import { ConfigContext, ExpoConfig } from 'expo/config';

// PREVIEW_BASE_URL lets the web build be served under a sub-path (the Studio preview). Phones ignore it.
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  experiments: { ...(config.experiments || {}), ...(process.env.PREVIEW_BASE_URL ? { baseUrl: process.env.PREVIEW_BASE_URL } : {}) },
});
