/** The encoder and drawing code from SR Code (sr.dexo.games), bundled as is. */
export function makeCode(message: string, type: number): {
  svg: string;
  size: string;
  bytes: number;
  capacity: number;
} | null;
