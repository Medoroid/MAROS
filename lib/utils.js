/**
 * Lightweight class-name joiner (clsx-style subset).
 * Design-system rule: always merge component classes through cn().
 */
export function cn(...parts) {
  return parts
    .flat(Infinity)
    .filter(Boolean)
    .join(" ");
}
