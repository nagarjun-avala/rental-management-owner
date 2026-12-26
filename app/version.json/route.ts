import type { AppVersionDTO } from "@/contracts";
import pkg from "../../package.json";

/**
 * This app's version, read by the server for the admin console footer (GET /admin/system/versions).
 * Vercel sets VERCEL_GIT_COMMIT_SHA at build time; elsewhere commit is null.
 */
export function GET() {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  const body: AppVersionDTO = { version: pkg.version, commit: sha ? sha.slice(0, 7) : null };
  return Response.json(body);
}
