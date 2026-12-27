import { useEffect, useState, type RefObject } from "react";

/**
 * Whether an element has come close to the screen yet. Stays true from then on.
 *
 * @param margin How close counts, as an IntersectionObserver rootMargin.
 */
export function useNear(element: RefObject<Element>, margin: string): boolean {
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (near) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setNear(true),
      { rootMargin: margin },
    );
    observer.observe(element.current!);
    return () => observer.disconnect();
  }, [element, margin, near]);

  return near;
}
