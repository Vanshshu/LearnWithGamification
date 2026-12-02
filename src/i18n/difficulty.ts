/** "BEGINNER" -> "difficulty.beginner", for display through t(). */
export function difficultyKey(value: string | null | undefined): string {
  return `difficulty.${(value ?? "beginner").toLowerCase()}`;
}
