import type { Dictionary } from "./dictionary";

/** Minimax over the words left: 1 if whoever just played ends up finishing the word, -1 if not. */
function evaluate(dictionary: Dictionary, prefix: string, mine: boolean, depth: number, memo: Map<string, number>): number {
  const seen = memo.get(prefix);
  if (seen !== undefined) return seen;

  const [lo, hi] = dictionary.range(prefix);
  let value = 0;
  if (hi - lo === 1 && dictionary.words[lo] === prefix) value = mine ? 1 : -1;
  else if (depth > 0) {
    const next = dictionary.nextLetters(prefix).map((letter) => evaluate(dictionary, prefix + letter, !mine, depth - 1, memo));
    value = mine ? Math.min(...next) : Math.max(...next);
  }
  memo.set(prefix, value);
  return value;
}

export function chooseLetter(dictionary: Dictionary, fragment: string): string {
  const memo = new Map<string, number>();
  const depth = fragment.length < 3 ? 4 : 12;
  const scored = dictionary.nextLetters(fragment).map((letter) => {
    const [lo, hi] = dictionary.range(fragment + letter);
    return {
      letter,
      // It leans towards common openings, and the noise lets it slip up now and then.
      score: evaluate(dictionary, fragment + letter, true, depth, memo) + Math.log10(hi - lo) / 3 + Math.random() * 1.5,
    };
  });
  return scored.reduce((best, next) => (next.score > best.score ? next : best)).letter;
}
