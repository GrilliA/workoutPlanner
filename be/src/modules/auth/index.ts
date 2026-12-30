// Public API of the auth module. Outside src/modules/auth import only from here.

// Router (mounted on /auth in routes/index.ts)
export { authRouter } from "./routes";

// Used by the coach composition router (reset a client's password) and by clients (invite emails)
export { replacePassword } from "./services/accountPassword";
export { hashPassword } from "./services/password";
export { normalizeEmail } from "./services/authValidation";
