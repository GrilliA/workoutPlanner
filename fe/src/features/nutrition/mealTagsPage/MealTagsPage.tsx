import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  ApiError,
  createCoachMealTag,
  getCoachMealTags,
  updateCoachMealTag,
  useMutation,
  useQuery,
  type ListedMealTag,
  type MealTagLists,
} from "@api";
import { Button } from "@components/button";
import { ConfirmDialog } from "@components/confirmDialog";
import { PageHeader } from "@components/pageHeader";
import { Skeleton } from "@components/skeleton";
import { toast } from "@components/toast";
import { createSerialQueue } from "@utils/createSerialQueue";
import { moveItemTo } from "@utils/moveItemTo";
import { useFocusBackAfterPending } from "@utils/useFocusBackAfterPending";
import { MealTagRow } from "../mealTagRow";
import { tagNameFieldId } from "../mappers/tagLabels";
import { MAX_LIVE_TAGS, MAX_TAG_NAME_LENGTH, archivedUsage, usageList } from "../mappers/usage";
import "@pages/coach/style.css";
import "./style.css";

const WRITE_ERROR = "Impossibile salvare il tag";

type TagWrite =
  | { kind: "rename"; tagId: number; name: string }
  | { kind: "move"; tagId: number; position: number }
  | { kind: "archive"; tagId: number };

const archiveMessage = (tag: ListedMealTag): string => {
  const rule = "Non potrai più sceglierlo per pasti nuovi, e un tag archiviato non torna attivo.";
  const usage = usageList(tag.planCount, tag.templateCount);

  if (usage === null) {
    return rule;
  }

  return `Resta dove è già usato (${usage}). ${rule}`;
};

function sendTagWrite(tagWrite: TagWrite) {
  if (tagWrite.kind === "rename") {
    return updateCoachMealTag(tagWrite.tagId, { name: tagWrite.name });
  }

  if (tagWrite.kind === "move") {
    return updateCoachMealTag(tagWrite.tagId, { position: tagWrite.position });
  }

  return updateCoachMealTag(tagWrite.tagId, { archived: true });
}

export function MealTagsPage() {
  const newTagId = useId();
  const [reloadCount, setReloadCount] = useState(0);
  const [newName, setNewName] = useState("");
  // Aggiungi tag was pressed with no name: told in words, until the name changes.
  const [hasNewNameError, setHasNewNameError] = useState(false);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const [archiving, setArchiving] = useState<ListedMealTag | null>(null);

  const tags = useQuery({
    queryKey: [reloadCount],
    queryFn: ({ signal }) => getCoachMealTags({ signal }),
    keepPreviousData: true,
  });

  const reload = () => setReloadCount((count) => count + 1);

  // Moves, renames and archivings are sent one at a time, in the order the coach made them:
  // a move carries a position, which only means something after the moves before it.
  // The list is read again once, when the last one is done.
  const [writeQueue] = useState(() => createSerialQueue(reload));

  // After an archiving the row goes away with its button: the focus goes to the next row (or
  // the previous one), and to the new tag field when no tag is left.
  const focusAfterArchiveRef = useRef<{ archivedTagId: number; nextTagId: number | null } | null>(
    null,
  );

  const reportWriteError = (error: ApiError) => {
    toast.error(ApiError.messageFrom(error, WRITE_ERROR));

    // The list on screen is stale: another tab archived or renamed the tag.
    if (error.status === 404 || error.status === 409) {
      reload();
    }
  };

  // The renamed tag shows its field as busy until its write is done.
  const [renamingTagId, setRenamingTagId] = useState<number | null>(null);

  // Run by the queue, not by useMutation: the queue waits for each write before the next one.
  const runWrite = async (tagWrite: TagWrite) => {
    if (tagWrite.kind === "rename") {
      setRenamingTagId(tagWrite.tagId);
    }

    try {
      await sendTagWrite(tagWrite);

      if (tagWrite.kind === "archive") {
        toast.success("Tag archiviato");
      }
    } catch (error) {
      // As in useMutation: only an ApiError becomes a message, anything else is a bug.
      if (!(error instanceof ApiError)) {
        throw error;
      }

      // The read after the last write also puts back an order that moved before the answer,
      // and shows what changed in another tab.
      toast.error(ApiError.messageFrom(error, WRITE_ERROR));
      focusAfterArchiveRef.current = null;
    } finally {
      if (tagWrite.kind === "rename") {
        setRenamingTagId(null);
      }
    }
  };

  const sendWrite = (tagWrite: TagWrite) => writeQueue.add(() => runWrite(tagWrite));

  const create = useMutation({
    mutationFn: (name: string) => createCoachMealTag(name),
    onSuccess: () => {
      setNewName("");
      reload();
    },
    onError: reportWriteError,
  });

  useFocusBackAfterPending(addButtonRef, create.isPending);

  const lists = tags.data;
  const liveTags = lists?.mealTags ?? [];
  const archivedTags = lists?.archivedMealTags ?? [];
  const isFull = liveTags.length >= MAX_LIVE_TAGS;
  const newTagNoteId = hasNewNameError ? `${newTagId}-error` : `${newTagId}-full`;
  const describedByOfNewTag = hasNewNameError || isFull ? newTagNoteId : undefined;

  // The move shows at once; the server rewrites the positions and the reload confirms them.
  const handleMove = (fromIndex: number, toIndex: number) => {
    const movedTag = liveTags[fromIndex];
    tags.setData((current): MealTagLists => ({
      mealTags: moveItemTo(current?.mealTags ?? [], fromIndex, toIndex),
      archivedMealTags: current?.archivedMealTags ?? [],
    }));
    sendWrite({ kind: "move", tagId: movedTag.id, position: toIndex });
  };

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    const name = newName.trim();

    if (isFull) {
      return;
    }

    if (name === "") {
      setHasNewNameError(true);
      document.getElementById(newTagId)?.focus();
      return;
    }

    create.mutate(name);
  };

  useEffect(() => {
    const pendingFocus = focusAfterArchiveRef.current;
    const stillLiveTags = lists?.mealTags ?? [];

    if (pendingFocus === null || stillLiveTags.some((tag) => tag.id === pendingFocus.archivedTagId)) {
      return;
    }

    focusAfterArchiveRef.current = null;
    const nextFieldId =
      pendingFocus.nextTagId === null ? newTagId : tagNameFieldId(pendingFocus.nextTagId);
    document.getElementById(nextFieldId)?.focus();
  }, [lists, newTagId]);

  const confirmArchive = () => {
    if (archiving !== null) {
      const archivedIndex = liveTags.findIndex((tag) => tag.id === archiving.id);
      const neighbour = liveTags[archivedIndex + 1] ?? liveTags[archivedIndex - 1] ?? null;
      focusAfterArchiveRef.current = {
        archivedTagId: archiving.id,
        nextTagId: neighbour === null ? null : neighbour.id,
      };
      sendWrite({ kind: "archive", tagId: archiving.id });
    }
    setArchiving(null);
  };

  return (
    <div className="meal-tags-page coach-page page-container">
      <PageHeader title="Tag pasti" subtitle="I nomi dei pasti che usi nei piani dei tuoi clienti." />

      {lists === undefined ? (
        <div className="loading" role="status">
          <span className="sr-only">Caricamento…</span>
          <Skeleton height="22rem" />
        </div>
      ) : (
        <>
          <section className="tags-card" aria-labelledby={`${newTagId}-title`}>
            <div className="tags-card__head">
              <h2 id={`${newTagId}-title`} className="tags-card__title">
                I tuoi tag
              </h2>
              <span className="count">
                {liveTags.length} di {MAX_LIVE_TAGS}
              </span>
            </div>
            <p className="intro">
              Ogni pasto del piano ha un tag. L&apos;ordine qui è l&apos;ordine in cui li proponi
              nell&apos;editor.
            </p>

            {liveTags.length === 0 ? (
              <p className="empty">Nessun tag attivo. Aggiungine uno qui sotto.</p>
            ) : (
              <ol className="tags" data-reorder-list>
                {liveTags.map((tag, index) => (
                  <MealTagRow
                    key={tag.id}
                    tag={tag}
                    index={index}
                    count={liveTags.length}
                    isRenaming={renamingTagId === tag.id}
                    onMove={handleMove}
                    onRename={(name) => sendWrite({ kind: "rename", tagId: tag.id, name })}
                    onArchive={() => setArchiving(tag)}
                  />
                ))}
              </ol>
            )}

            <form className="add" noValidate onSubmit={handleCreate}>
              <label htmlFor={newTagId} className="sr-only">
                Nuovo tag
              </label>
              <input
                id={newTagId}
                className="input-base"
                placeholder="Nuovo tag, es. Pre nanna"
                required
                maxLength={MAX_TAG_NAME_LENGTH}
                disabled={isFull}
                aria-describedby={describedByOfNewTag}
                aria-invalid={hasNewNameError ? "true" : undefined}
                value={newName}
                onChange={(event) => {
                  setNewName(event.target.value);
                  setHasNewNameError(false);
                }}
              />
              <Button
                ref={addButtonRef}
                variant="primary"
                type="submit"
                disabled={isFull}
                loading={create.isPending}
              >
                Aggiungi tag
              </Button>
              {hasNewNameError ? (
                <p id={`${newTagId}-error`} className="input-error new-tag-error">
                  Scrivi il nome del nuovo tag.
                </p>
              ) : null}
              {isFull ? (
                <p id={`${newTagId}-full`} className="full">
                  Hai {MAX_LIVE_TAGS} tag, il massimo: archiviane uno per aggiungerne un altro.
                </p>
              ) : null}
            </form>
          </section>

          {archivedTags.length > 0 ? (
            <details className="archived-card" open>
              <summary>Archiviati ({archivedTags.length})</summary>
              <ul className="archived">
                {archivedTags.map((tag) => (
                  <li key={tag.id} className="archived__row">
                    <span className="archived__name">{tag.name}</span>
                    <span className="count">{archivedUsage(tag.planCount, tag.templateCount)}</span>
                  </li>
                ))}
              </ul>
              <p className="intro">
                Un tag archiviato non si può più scegliere, ma i piani e i template che lo usano lo
                tengono.
              </p>
            </details>
          ) : null}
        </>
      )}

      <ConfirmDialog
        isOpen={archiving !== null}
        title={archiving === null ? "" : `Archiviare "${archiving.name}"?`}
        message={archiving === null ? "" : archiveMessage(archiving)}
        confirmLabel="Archivia"
        onConfirm={confirmArchive}
        onCancel={() => setArchiving(null)}
      />
    </div>
  );
}
