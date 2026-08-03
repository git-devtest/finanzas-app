export const logger = {
  info: (msg: string, meta?: Record<string, unknown>) => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[INFO] ${msg}`, meta ? JSON.stringify(meta) : '');
    }
  },
  error: (msg: string, error?: unknown) => {
    console.error(`[ERROR] ${msg}`, error);
  },
  warn: (msg: string) => {
    console.warn(`[WARN] ${msg}`);
  },
};