import { useEffect, useRef, useState } from "react";
import { ApiError, isAbortError } from "./client";

type MutationFnContext = {
  signal: AbortSignal;
};

type MutationOptions<TVars, TData> = {
  mutationFn: (variables: TVars, context: MutationFnContext) => Promise<TData>;
  onSuccess?: (data: TData, variables: TVars) => void;
  onError?: (error: ApiError, variables: TVars) => void;
};

type MutationState<TVars> = {
  status: "idle" | "pending";
  variables: TVars | undefined;
};

export function useMutation<TVars = void, TData = unknown>({
  mutationFn,
  onSuccess,
  onError,
}: MutationOptions<TVars, TData>) {
  const [state, setState] = useState<MutationState<TVars>>({
    status: "idle",
    variables: undefined,
  });
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  const run = async (variables: TVars) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setState({ status: "pending", variables });

    const result = await mutationFn(variables, { signal: controller.signal }).then(
      (data) => ({ ok: true as const, data }),
      (error: unknown) => ({ ok: false as const, error }),
    );

    if (controller.signal.aborted) {
      return;
    }

    setState({ status: "idle", variables });

    if (result.ok) {
      onSuccess?.(result.data, variables);
      return;
    }

    if (isAbortError(result.error)) {
      return;
    }

    // apiRequest turns every network, HTTP and response failure into an ApiError: anything
    // else is a bug, left unhandled so it shows up instead of becoming an error toast.
    if (!(result.error instanceof ApiError)) {
      throw result.error;
    }

    onError?.(result.error, variables);
  };

  const mutate = (variables: TVars) => {
    void run(variables);
  };

  return {
    mutate,
    isPending: state.status === "pending",
    variables: state.variables,
  };
}
