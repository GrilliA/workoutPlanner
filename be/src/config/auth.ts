const DEFAULT_ACCESS_EXPIRES = "15m";

function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

const WEB_PROTOCOLS = ["http:", "https:"];

/** The web page that sets the new password. No default: a wrong page would get live tokens. */
function resetLinkBase(): string | null {
  const value = (process.env.RESET_LINK_BASE ?? "").trim();

  if (!URL.canParse(value) || !WEB_PROTOCOLS.includes(new URL(value).protocol)) {
    return null;
  }

  return value;
}

export const authConfig = {
  accessSecret: () => requireEnv("JWT_ACCESS_SECRET"),
  accessExpiresIn: () => process.env.JWT_ACCESS_EXPIRES ?? DEFAULT_ACCESS_EXPIRES,
  refreshExpiresDays: () => Number(process.env.JWT_REFRESH_EXPIRES_DAYS ?? "7"),
  resetExpiresHours: () => Number(process.env.RESET_TOKEN_EXPIRES_HOURS ?? "1"),
  resetLinkBase,
  bcryptRounds: () => Number(process.env.BCRYPT_ROUNDS ?? "12"),
};
