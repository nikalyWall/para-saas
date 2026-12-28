// Public identifiers only. The Edge Function independently verifies the signed
// Vercel workload identity before handling any data or opening a transaction.
export const demo = {
  origin: "https://para-saas.vercel.app",
  endpoint: "https://aqpjkfdkayolbdpjamru.supabase.co/functions/v1/para-saas",
  projectId: "prj_wJZzNXpDX2vYFZYAi4pzvQ6M6zwm",
  teamId: "team_75KbJA6m610uqhBem0gDhNtb",
  team: "u9eutrons-projects",
  name: "para-saas",
} as const;

export function isHostedDemo(settings: Record<string, string | undefined>) {
  return (
    settings.VERCEL === "1" &&
    settings.VERCEL_ENV === "production" &&
    settings.VERCEL_PROJECT_ID === demo.projectId &&
    !settings.PARA_DATABASE_URL &&
    !settings.PARA_PLAN_MODE
  );
}
