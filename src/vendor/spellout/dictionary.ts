/** A sorted word list, searched by how words begin. */
export class Dictionary {
  constructor(readonly words: string[]) {}

  private lowerBound(prefix: string): number {
    let lo = 0;
    let hi = this.words.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.words[mid] < prefix) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  /** [start, end) of the words beginning with prefix. "~" sorts after every letter. */
  range(prefix: string): [number, number] {
    return [this.lowerBound(prefix), this.lowerBound(prefix + "~")];
  }

  nextLetters(fragment: string): string[] {
    const [lo, hi] = this.range(fragment);
    const letters: string[] = [];
    for (let i = this.words[lo] === fragment ? lo + 1 : lo; i < hi; ) {
      const letter = this.words[i][fragment.length];
      letters.push(letter);
      i = this.lowerBound(fragment + letter + "~");
    }
    return letters;
  }
}

let loaded: Promise<Dictionary> | null = null;

export function loadDictionary(): Promise<Dictionary> {
  loaded ??= fetch("/words/spellout.txt")
    .then((response) => {
      if (!response.ok) throw new Error(`Word list returned ${response.status}`);
      return response.text();
    })
    .then((text) => {
      let word = "";
      return new Dictionary(Array.from(text.matchAll(/(\d)(\D*)/g), ([, shared, rest]) => (word = word.slice(0, Number(shared)) + rest)));
    })
    .catch((error) => {
      loaded = null; // the next visit tries again
      throw error;
    });
  return loaded;
}
