import { useEffect, useRef } from 'react';

/** Close a popover when the user clicks outside it or presses Escape. */
export function useClickOutside(onOutside, enabled = true) {
  const ref = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;

    const handlePointer = (event) => {
      if (ref.current && !ref.current.contains(event.target)) onOutside();
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') onOutside();
    };

    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [onOutside, enabled]);

  return ref;
}
