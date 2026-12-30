/** Drizzle wraps the driver error, so the code can sit on `cause`. */
const hasDatabaseCode = (error: unknown, code: string): boolean => {
  const databaseError = error as {
    code?: string;
    cause?: { code?: string };
  };

  return databaseError?.code === code || databaseError?.cause?.code === code;
};

export const isUniqueViolation = (error: unknown): boolean => hasDatabaseCode(error, "23505");

/** Two transactions waited for each other and Postgres rolled this one back: it can run again. */
export const isDeadlock = (error: unknown): boolean => hasDatabaseCode(error, "40P01");
