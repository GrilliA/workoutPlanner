import { useAuth } from "../../src/features/auth";
import { NewProgramScreen } from "../../src/features/programs";

export default function NewWorkoutRoute() {
  const { user } = useAuth();
  return user ? <NewProgramScreen key={user.id} userId={user.id} /> : null;
}
