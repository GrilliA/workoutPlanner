import { router } from "expo-router";
import { useEffect, useState } from "react";
import { LoadingBlock } from "../../components";
import { ProgramSaved } from "./ProgramSaved";
import { ProgramStart } from "./ProgramStart";
import {
  deleteNewProgramDraft,
  readNewProgramDraft,
  saveNewProgramDraft,
} from "./programDraftFile";
import { describeProgram } from "./programEditing";
import { ResumeDraftSheet } from "./ResumeDraftSheet";
import { WorkoutBuilder } from "./WorkoutBuilder";
import type { WorkoutDraft } from "./workoutDraft";

type NewProgramScreenProps = {
  userId: number;
};

/** A new program from the first choice to the save. A draft left halfway is offered again. */
export function NewProgramScreen({ userId }: NewProgramScreenProps) {
  const [isReading, setIsReading] = useState(true);
  const [keptDraft, setKeptDraft] = useState<WorkoutDraft | null>(null);
  const [startedDraft, setStartedDraft] = useState<WorkoutDraft | null>(null);
  const [savedDraft, setSavedDraft] = useState<WorkoutDraft | null>(null);

  useEffect(() => {
    let isCancelled = false;

    void readNewProgramDraft(userId).then((draft) => {
      if (!isCancelled) {
        setKeptDraft(draft);
        setIsReading(false);
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [userId]);

  if (isReading) {
    return <LoadingBlock />;
  }

  if (savedDraft) {
    return <ProgramSaved summary={describeProgram(savedDraft)} />;
  }

  if (startedDraft) {
    return (
      <WorkoutBuilder
        initialDraft={startedDraft}
        onKeepDraft={(draft) => saveNewProgramDraft(userId, draft)}
        onSaved={(draft) => {
          deleteNewProgramDraft(userId);
          setSavedDraft(draft);
        }}
      />
    );
  }

  return (
    <>
      <ProgramStart onStart={setStartedDraft} onBack={() => router.back()} />
      <ResumeDraftSheet
        draft={keptDraft}
        onResume={setStartedDraft}
        onDiscard={() => {
          deleteNewProgramDraft(userId);
          setKeptDraft(null);
        }}
      />
    </>
  );
}
