/**
 * Where the server runs, so data from previews and local runs can be told apart
 * from the real site: Vercel sets VERCEL_ENV to production (the main branch),
 * preview (any other branch) or development (vercel dev); anything else, such
 * as npm run dev, is 'local'.
 */
export type DeployEnv = 'production' | 'preview' | 'development' | 'local';

/** The DeployEnv of this process, from VERCEL_ENV. */
export function deployEnv(env: NodeJS.ProcessEnv = process.env): DeployEnv {
  const v = env.VERCEL_ENV;
  return v === 'production' || v === 'preview' || v === 'development' ? v : 'local';
}
