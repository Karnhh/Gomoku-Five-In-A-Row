/**
 * Where the server runs, so data from previews and local runs can be told apart
 * from the real site: Vercel sets VERCEL_ENV to production (the main branch),
 * preview (any other branch) or development (vercel dev); anything else, such
 * as npm run dev, is 'local'.
 */
export type DeployEnv = 'production' | 'preview' | 'development' | 'local';

/** The DeployEnv of this process, from VERCEL_ENV. */
export function deployEnv(env: NodeJS.ProcessEnv = process.env): DeployEnv {
  const { VERCEL_ENV: name } = env;
  return name === 'production' || name === 'preview' || name === 'development' ? name : 'local';
}
