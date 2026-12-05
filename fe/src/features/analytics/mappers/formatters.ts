export const athleteLabel = (name: string | null, athleteId: number): string =>
  name?.trim() || `Cliente #${athleteId}`;
