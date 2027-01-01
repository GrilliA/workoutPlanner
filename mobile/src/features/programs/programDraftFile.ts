import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";
import { decodeWorkoutDraft, encodeWorkoutDraft } from "./programDraftCodec";
import type { WorkoutDraft } from "./workoutDraft";

/**
 * The new program the athlete is still building, one per user. It survives
 * leaving the screen and the app being killed, until it is saved or thrown away.
 */
const draftDirectory = (userId: number): Directory =>
  new Directory(Paths.document, "program", String(userId));

const draftFile = (userId: number): File =>
  new File(draftDirectory(userId), "new-program.json");

const hasDisk = Platform.OS !== "web";

export async function readNewProgramDraft(userId: number): Promise<WorkoutDraft | null> {
  if (!hasDisk) {
    return null;
  }

  try {
    const file = draftFile(userId);
    return file.exists ? decodeWorkoutDraft(await file.text()) : null;
  } catch {
    return null;
  }
}

/** False when the phone could not write it: the screen then asks before leaving. */
export function saveNewProgramDraft(userId: number, draft: WorkoutDraft): boolean {
  if (!hasDisk) {
    return false;
  }

  try {
    draftDirectory(userId).create({ intermediates: true, idempotent: true });
    const temporaryFile = new File(draftDirectory(userId), "new-program.json.tmp");
    temporaryFile.create({ intermediates: true, overwrite: true });
    temporaryFile.write(encodeWorkoutDraft(draft));
    temporaryFile.moveSync(draftFile(userId), { overwrite: true });
    return true;
  } catch {
    return false;
  }
}

/** After the save, on "Ricomincia" and when the account is deleted. */
export function deleteNewProgramDraft(userId: number): void {
  if (!hasDisk) {
    return;
  }

  try {
    const directory = draftDirectory(userId);
    if (directory.exists) {
      directory.delete();
    }
  } catch {
    // A leftover draft is replaced by the next one.
  }
}
