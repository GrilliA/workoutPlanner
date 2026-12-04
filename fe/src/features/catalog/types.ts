/** An exercise as picked from the catalog (or typed as free text: catalogId null). */
export type PickerExercise = {
  name: string;
  catalogId: string | null;
  nameIt?: string | null;
  nameEn?: string | null;
  imageUrl?: string | null;
  imageUrlEnd?: string | null;
};

export const EMPTY_PICKER_EXERCISE: PickerExercise = {
  name: "",
  catalogId: null,
  nameIt: null,
  nameEn: null,
  imageUrl: null,
  imageUrlEnd: null,
};
