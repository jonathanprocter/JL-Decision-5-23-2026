import "dotenv/config";

type EnvName =
  | "VITE_APP_ID"
  | "ANTHROPIC_API_KEY"
  | "ANTHROPIC_MODEL"
  | "DATABASE_URL"
  | "BUILT_IN_FORGE_API_KEY"
  | "BUILT_IN_FORGE_API_URL"
  | "JWT_SECRET"
  | "OAUTH_SERVER_URL"
  | "OWNER_OPEN_ID"
  | "OWNER_NAME";

type RuntimeEnv = Partial<Record<EnvName, string | undefined>>;

const runtimeEnv: RuntimeEnv = {};

export function applyRuntimeEnv(env: RuntimeEnv) {
  for (const [key, value] of Object.entries(env) as Array<
    [EnvName, string | undefined]
  >) {
    if (value && value.length > 0) {
      runtimeEnv[key] = value;
    }
  }
}

const readEnv = (name: EnvName): string | undefined => {
  const value = runtimeEnv[name] ?? process.env[name];
  return value && value.length > 0 ? value : undefined;
};

export const ENV = {
  get appId() {
    return readEnv("VITE_APP_ID");
  },
  get anthropicApiKey() {
    return readEnv("ANTHROPIC_API_KEY");
  },
  get anthropicModel() {
    return readEnv("ANTHROPIC_MODEL");
  },
  get databaseUrl() {
    return readEnv("DATABASE_URL");
  },
  get forgeApiKey() {
    return readEnv("BUILT_IN_FORGE_API_KEY");
  },
  get forgeApiUrl() {
    return readEnv("BUILT_IN_FORGE_API_URL");
  },
  get jwtSecret() {
    return readEnv("JWT_SECRET");
  },
  get oauthServerUrl() {
    return readEnv("OAUTH_SERVER_URL");
  },
  get ownerOpenId() {
    return readEnv("OWNER_OPEN_ID");
  },
  get ownerName() {
    return readEnv("OWNER_NAME");
  },
} as const;
