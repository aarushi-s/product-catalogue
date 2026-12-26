import path from 'node:path';
import { createApp } from './app';
import { loadEnv } from './config/env';

const env = loadEnv(process.env);
const isProduction = env.NODE_ENV === 'production';

const app = createApp({
  isProduction,
  webDir: isProduction ? path.resolve(import.meta.dirname, '../dist') : undefined,
});

app.listen(env.PORT, (error) => {
  if (error) throw error;
  console.log(`API listening on http://localhost:${env.PORT}`);
});
