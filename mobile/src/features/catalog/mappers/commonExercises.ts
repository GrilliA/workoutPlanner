import { catalogImageUrlsFromId } from "../../../api/catalogMedia";

export type MuscleGroup = "Petto" | "Schiena" | "Gambe" | "Spalle" | "Braccia";

export type CommonExercise = {
  id: string;
  name: string;
  nameIt: string;
  muscleGroup: MuscleGroup;
  imageUrl: string;
};

const commonExercise = (
  id: string,
  name: string,
  nameIt: string,
  muscleGroup: MuscleGroup,
): CommonExercise => ({
  id,
  name,
  nameIt,
  muscleGroup,
  imageUrl: catalogImageUrlsFromId(id).imageUrl,
});

/**
 * The first list of the exercise picker, most common first. Chosen by hand,
 * because the catalog does not say how used an exercise is. Ids and names are
 * the ones of the catalog.
 */
export const COMMON_EXERCISES: readonly CommonExercise[] = [
  commonExercise("Barbell_Bench_Press_-_Medium_Grip", "Barbell Bench Press - Medium Grip", "Panca piana", "Petto"),
  commonExercise("Barbell_Squat", "Barbell Squat", "Squat", "Gambe"),
  commonExercise("Wide-Grip_Lat_Pulldown", "Wide-Grip Lat Pulldown", "Lat machine", "Schiena"),
  commonExercise("Barbell_Shoulder_Press", "Barbell Shoulder Press", "Military press", "Spalle"),
  commonExercise("Bent_Over_Barbell_Row", "Bent Over Barbell Row", "Rematore con bilanciere", "Schiena"),
  commonExercise("Leg_Press", "Leg Press", "Leg press", "Gambe"),
  commonExercise("Incline_Dumbbell_Press", "Incline Dumbbell Press", "Panca inclinata manubri", "Petto"),
  commonExercise("Side_Lateral_Raise", "Side Lateral Raise", "Alzate laterali", "Spalle"),
  commonExercise("Pullups", "Pullups", "Trazioni", "Schiena"),
  commonExercise("Triceps_Pushdown", "Triceps Pushdown", "Pushdown tricipiti", "Braccia"),
  commonExercise("Barbell_Curl", "Barbell Curl", "Curl bilanciere", "Braccia"),
  commonExercise("Barbell_Deadlift", "Barbell Deadlift", "Stacco da terra", "Schiena"),
  commonExercise("Dumbbell_Bench_Press", "Dumbbell Bench Press", "Panca manubri", "Petto"),
  commonExercise("Leg_Extensions", "Leg Extensions", "Leg extension", "Gambe"),
  commonExercise("Lying_Leg_Curls", "Lying Leg Curls", "Leg curl", "Gambe"),
  commonExercise("Romanian_Deadlift", "Romanian Deadlift", "Stacco rumeno", "Gambe"),
  commonExercise("Seated_Cable_Rows", "Seated Cable Rows", "Rematore ai cavi", "Schiena"),
  commonExercise("Dumbbell_Shoulder_Press", "Dumbbell Shoulder Press", "Military press manubri", "Spalle"),
  commonExercise("Dumbbell_Flyes", "Dumbbell Flyes", "Croci manubri", "Petto"),
  commonExercise("Hammer_Curls", "Hammer Curls", "Hammer curl", "Braccia"),
  commonExercise("Barbell_Hip_Thrust", "Barbell Hip Thrust", "Hip thrust", "Gambe"),
  commonExercise("Dumbbell_Lunges", "Dumbbell Lunges", "Affondi manubri", "Gambe"),
  commonExercise("Standing_Calf_Raises", "Standing Calf Raises", "Alzate polpacci", "Gambe"),
  commonExercise("One-Arm_Dumbbell_Row", "One-Arm Dumbbell Row", "Rematore manubrio", "Schiena"),
  commonExercise("Butterfly", "Butterfly", "Peck deck", "Petto"),
  commonExercise("Cable_Crossover", "Cable Crossover", "Incroci ai cavi", "Petto"),
  commonExercise("Pushups", "Pushups", "Piegamenti", "Petto"),
  commonExercise("Chin-Up", "Chin-Up", "Trazioni supina", "Schiena"),
  commonExercise("Face_Pull", "Face Pull", "Face pull", "Spalle"),
  commonExercise("EZ-Bar_Skullcrusher", "EZ-Bar Skullcrusher", "French press", "Braccia"),
];
