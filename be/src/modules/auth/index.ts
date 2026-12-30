// Public API of the auth module. Outside src/modules/auth import only from here.

// Router (mounted on /auth in routes/index.ts)
export { authRouter } from "./routes";

// Used by the coach composition router (reset a client's password) and by clients (invite emails)
export { replacePassword } from "./services/accountPassword";
export { hashPassword } from "./services/password";
export { normalizeEmail } from "./services/authValidation";

// Used by programs and coaching before they add data to a user
export { lockActiveUser } from "./services/activeUser";

// Account deletion: the work of the other modules, registered in routes/index.ts
export { setAccountDeletionSteps } from "./services/accountDeletionSteps";
export type { AccountDeletionSteps } from "./services/accountDeletionSteps";
