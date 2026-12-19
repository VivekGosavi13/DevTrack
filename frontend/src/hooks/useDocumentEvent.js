import { useEffect } from 'react';

/** Attach a document-level listener for the lifetime of a component. */
export function useDocumentEvent(type, handler, enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined;
    document.addEventListener(type, handler);
    return () => document.removeEventListener(type, handler);
  }, [type, handler, enabled]);
}
