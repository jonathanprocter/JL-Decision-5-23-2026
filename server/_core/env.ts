import "dotenv/config";

const readEnv = (name: string): string | undefined => {
  const value = process.env[name];
  return value && value.length > 0 ? value : undefined;
};

export const ENV = {
  appId: readEnv("VITE_APP_ID"),
  anthropicApiKey: readEnv("ANTHROPIC_API_KEY"),
  anthropicModel: readEnv("ANTHROPIC_MODEL"),
  databaseUrl: readEnv("DATABASE_URL"),
  forgeApiKey: readEnv("BUILT_IN_FORGE_API_KEY"),
  forgeApiUrl: readEnv("BUILT_IN_FORGE_API_URL"),
  jwtSecret: readEnv("JWT_SECRET"),
  oauthServerUrl: readEnv("OAUTH_SERVER_URL"),
  ownerOpenId: readEnv("OWNER_OPEN_ID"),
  ownerName: readEnv("OWNER_NAME"),
} as const;
