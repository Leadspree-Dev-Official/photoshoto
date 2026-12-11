/**
 * Fails loudly when required env vars are missing in production/CI deploys.
 * Local dev and demo mode are allowed to run without Supabase keys.
 */
const requiredPublic = [
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
];

const requiredServer = [
  "SUPABASE_SERVICE_ROLE_KEY",
];

const isProd =
  process.env.VERCEL_ENV === "production" ||
  (process.env.NODE_ENV === "production" && process.env.CI === "true");

const isPreview = process.env.VERCEL_ENV === "preview";
const strict = isProd || isPreview || process.env.REQUIRE_ENV === "true";

const missing = [];
for (const key of [...requiredPublic, ...requiredServer]) {
  if (!process.env[key]) missing.push(key);
}

if (missing.length === 0) {
  console.log("verify-env: ok");
  process.exit(0);
}

const msg = `verify-env: missing required env vars:\n${missing.map((k) => ` - ${k}`).join("\n")}`;
if (strict) {
  console.error(msg);
  console.error("Set the variables (Vercel project settings / .env.local) before deploying.");
  process.exit(1);
}

console.warn(msg);
console.warn("Continuing because this is not a strict production deploy (demo mode is allowed).");
