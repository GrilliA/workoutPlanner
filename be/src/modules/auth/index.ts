// Public API of the auth module. Outside src/modules/auth import only from here.
export { authRouter } from "./routes";

// Access token check (used by middleware/requireAuth)
export { verifyAccessToken } from "./services/accessToken";

// Used by the coach composition router (reset password) and clients (email of an invite)
export { hashPassword } from "./services/password";
export { normalizeEmail } from "./services/authValidation";
