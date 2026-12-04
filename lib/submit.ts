"use client";
import { startTransition, type FormEvent } from "react";

/**
 * Submit a form to a server action WITHOUT React 19's automatic form reset,
 * so typed values and selections stay in place when the server returns an error.
 */
export function submitWith(dispatch: (fd: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
}
