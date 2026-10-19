import { defineRailway, github, preserve, project, service } from "railway/iac";

export default defineRailway(() => {
  const mascateB2b = github("iguinhoo0/mascate-b2b", { branch: "main", checkSuites: false });

  const web = service("web", {
    source: mascateB2b,
    build: { buildCommand: "pnpm install --frozen-lockfile && pnpm turbo run build --filter=@mascate/web", buildEnvironment: "V3", builder: "RAILPACK" },
    start: "pnpm --filter @mascate/web start",
    replicas: { "sfo": 1 },
    domains: [{ domain: "mascateb2b.com.br", port: 3000 }, { domain: "www.mascateb2b.com.br", port: 3000 }],
    env: { NEXT_PUBLIC_API_URL: preserve(), NEXT_PUBLIC_CONTATO_EMAIL: preserve(), NEXT_PUBLIC_RESPONSAVEL: preserve(), NEXT_PUBLIC_SITE_URL: preserve(), NEXT_PUBLIC_WHATSAPP: preserve(), NODE_ENV: preserve() },
  });
  const api = service("api", {
    source: mascateB2b,
    build: { buildCommand: "pnpm install --frozen-lockfile && pnpm turbo run build --filter=@mascate/api", buildEnvironment: "V3", builder: "RAILPACK" },
    start: "pnpm --filter @mascate/api start",
    replicas: { "sfo": 1 },
    env: { ADMIN_EMAIL: preserve(), ADMIN_NOME: preserve(), API_PUBLIC_URL: preserve(), COOKIE_DOMAIN: preserve(), DATABASE_URL: preserve(), DIRECT_URL: preserve(), EMAIL_FROM: preserve(), NODE_ENV: preserve(), R2_ACCESS_KEY_ID: preserve(), R2_ACCOUNT_ID: preserve(), R2_BUCKET: preserve(), R2_PUBLIC_URL: preserve(), R2_SECRET_ACCESS_KEY: preserve(), RESEND_API_KEY: preserve(), SESSION_SECRET: preserve(), WEB_URL: preserve() },
  });

  return project("mascate-b2b", {
    variables: { managed: true },
    resources: [web, api],
  });
});
