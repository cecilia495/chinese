export function siteOrigin() {
  if (process.env.BETTER_AUTH_URL) return new URL(process.env.BETTER_AUTH_URL).origin;
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
}

export function previewBranchOrigin() {
  if (!process.env.BETTER_AUTH_URL && process.env.VERCEL_ENV === "preview" && process.env.VERCEL_BRANCH_URL) {
    return `https://${process.env.VERCEL_BRANCH_URL}`;
  }
}

export function additionalSiteOrigins(): string[] {
  const branch = previewBranchOrigin();
  if (branch) return [branch];

  // Vercel provides a unique hostname for a staged production deployment.
  // Deployment Protection still controls who can reach that hostname.
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_URL) {
    return [`https://${process.env.VERCEL_URL}`];
  }
  return [];
}

export function allowedSiteOrigin(origin: string | null) {
  return origin !== null && (origin === siteOrigin() || additionalSiteOrigins().includes(origin));
}
