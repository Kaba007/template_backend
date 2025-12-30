// Debug logger - only logs in development
const isDev = import.meta.env.DEV;

export const debug = {
  log: (...args) => isDev && console.log(...args),
  warn: (...args) => isDev && console.warn(...args),
  error: (...args) => console.error(...args), // Always log errors
};
