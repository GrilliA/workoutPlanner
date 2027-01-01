import { useNavigation } from "expo-router";
import { usePreventRemove, type NavigationAction } from "expo-router/react-navigation";
import { useEffect, useState } from "react";

/**
 * Stops the way out of the screen (arrow, gesture, Android button) while there
 * is work to lose, until the athlete says to go anyway. During the save it only
 * waits: leaving then would not tell whether the program was stored.
 */
export function useLeaveConfirmation(losesWork: boolean, isSaving: boolean) {
  const navigation = useNavigation();
  const [stoppedAction, setStoppedAction] = useState<NavigationAction | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);

  usePreventRemove((losesWork || isSaving) && !isLeaving, ({ data }) => {
    if (!isSaving) {
      setStoppedAction(data.action);
    }
  });

  // After the render that lets the screen go.
  useEffect(() => {
    if (isLeaving && stoppedAction) {
      navigation.dispatch(stoppedAction);
    }
  }, [isLeaving]);

  return {
    isOpen: stoppedAction !== null && !isLeaving,
    stay: () => setStoppedAction(null),
    leave: () => setIsLeaving(true),
  };
}
