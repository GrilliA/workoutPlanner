import { useEffect, useRef, useState } from "react";
import { ApiError, isAbortError } from "./client";

const EMPTY_QUERY_KEY: readonly unknown[] = [];

type QueryFnContext = {
  signal: AbortSignal;
};

type ThrowOnError<T> =
  | boolean
  | ((error: ApiError, data: T | undefined) => boolean);

type QueryOptions<T> = {
  queryFn: (context: QueryFnContext) => Promise<T>;
  queryKey?: readonly unknown[];
  throwOnError?: ThrowOnError<T>;
  onError?: (error: ApiError) => void;
  keepPreviousData?: boolean;
};

type QueryState<T> = {
  data: T | undefined;
  /** An ApiError the options chose to throw, or a programming error (always thrown). */
  error: Error | null;
  status: "pending" | "success";
};

type QueryLiveOptions<T> = {
  queryFn: (context: QueryFnContext) => Promise<T>;
  throwOnError: ThrowOnError<T>;
  onError?: (error: ApiError) => void;
  keepPreviousData: boolean;
};

const shouldThrow = <T>(
  throwOnError: ThrowOnError<T>,
  error: ApiError,
  data: T | undefined,
): boolean =>
  typeof throwOnError === "function" ? throwOnError(error, data) : throwOnError;

export function useQuery<T>({
  queryFn,
  queryKey = EMPTY_QUERY_KEY,
  throwOnError = true,
  onError,
  keepPreviousData = false,
}: QueryOptions<T>) {
  const [state, setState] = useState<QueryState<T>>({
    data: undefined,
    error: null,
    status: "pending",
  });
  const dataRef = useRef(state.data);
  const optionsRef = useRef<QueryLiveOptions<T>>({
    queryFn,
    throwOnError,
    onError,
    keepPreviousData,
  });

  useEffect(() => {
    dataRef.current = state.data;
    optionsRef.current = {
      queryFn,
    throwOnError,
      onError,
      keepPreviousData,
    };
  }, [state.data, queryFn, throwOnError, onError, keepPreviousData]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const run = optionsRef.current.queryFn;

    if (!optionsRef.current.keepPreviousData) {
      setState((current) =>
        current.status === "pending" && current.data === undefined
          ? current
          : { data: undefined, error: null, status: "pending" },
      );
    }

    void run({ signal })
      .then((data) => {
        if (signal.aborted) {
          return;
        }

        setState({ data, error: null, status: "success" });
      })
      .catch((err: unknown) => {
        if (signal.aborted || isAbortError(err)) {
          return;
        }

        const options = optionsRef.current;
        const data = dataRef.current;

        // apiRequest turns every network, HTTP and response failure into an ApiError: anything
        // else is a bug in a queryFn or a mapper, and goes to the ErrorBoundary as it is.
        if (!(err instanceof ApiError)) {
          setState({ data, error: err instanceof Error ? err : new Error(String(err)), status: "success" });
          return;
        }

        const error = err;

        if (shouldThrow(options.throwOnError, error, data)) {
          setState({
            data: options.keepPreviousData ? data : undefined,
            error,
            status: "success",
          });
          return;
        }

        options.onError?.(error);
        setState((current) => ({
          data: current.data,
          error: null,
          status: "success",
        }));
      });

    return () => {
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- queryKey is the dep list (TanStack-style)
  }, queryKey);

  if (state.error) {
    throw state.error;
  }

  const setData = (update: T | ((prev: T | undefined) => T | undefined)) => {
    setState((current) => ({
      data:
        typeof update === "function"
          ? (update as (prev: T | undefined) => T | undefined)(current.data)
          : update,
      error: null,
      status: "success",
    }));
  };

  return {
    data: state.data,
    isPending: state.status === "pending",
    setData,
  };
}
