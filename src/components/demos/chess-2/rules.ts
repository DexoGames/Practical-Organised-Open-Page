// How the pieces on the test board move, by the same rules as the game's MoveGen.cs.
// Squares count from 0 at a1 to 63 at h8.

export type Side = "white" | "black" | "neutral";

export interface Piece {
  id: number;
  kind: string;
  side: Side;
  square: number;
  taken?: boolean;
  /** Turns a Berserker has left to rest after taking something. */
  tired?: number;
}

export interface Move {
  to: number;
  how: "step" | "shot" | "swap";
  takes?: Piece;
}

type Step = [x: number, y: number];

const STRAIGHT: Step[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAGONAL: Step[] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const AROUND = [...STRAIGHT, ...DIAGONAL];

export const RULES: Record<string, string> = {
  king: "1 in any direction. Lose it and you lose the game.",
  queen: "Any distance in any direction.",
  steward: "Any distance sideways, 1 any other way. Beside a king it moves like a Queen.",
  archer: "Shoots 2 or more away in a straight line without moving. Walks 1 in any direction, without taking.",
  wizard: "Any distance in a straight line. Can swap places with a Witch from anywhere.",
  witch: "Any distance diagonally. Can swap places with a Wizard from anywhere.",
  berserker: "Any distance forward, sideways or diagonally back. After taking, it moves like a King for 2 turns.",
  noble: "1 in any direction. Can swap with a friend beside it.",
  crusader: "Steps sideways or diagonally forward. Takes 1 or 2 straight ahead. Becomes Jesus at the far end.",
  jesus: "Anywhere within 2 squares, over anything.",
  lancer: "1 or 2 forward. Takes 1 or 2 diagonally forward. Nothing can be in the way.",
  fool: "1 in any direction. Vaults a line of pieces beside it, landing just past the end.",
  duke: "1 in any direction. Beside a friend it moves like a Rook too.",
  squire: "1 in any direction, or leaps 2 in a straight line.",
  archbishop: "Any distance diagonally, or 1 forward without taking.",
  prince: "1 diagonally. Beside a friend it moves like a Rook instead.",
  jouster: "Leaps 2, 4 or 6 in a straight line, or moves 1 diagonally.",
  cleric: "1 diagonally, or jumps like a Knight: far forward or wide and back.",
  brigand: "1 forward, or 2 on its first move. Takes only by slipping diagonally past an enemy beside it.",
  sapper: "1 forward. Takes diagonally forward. Tunnels under a line of pieces in front of it.",
  courser: "Leaps exactly 2 in a straight line, or 1 diagonally.",
  peasant: "Belongs to nobody. Either player can move it 1 in any direction. It can't take.",
};

const LETTERS: Record<string, string> = {
  k: "king", w: "steward", a: "archer", e: "wizard", y: "witch", x: "berserker", o: "noble", u: "crusader", "^": "lancer",
  v: "fool", i: "duke", s: "squire", h: "archbishop", c: "prince", j: "jouster", l: "cleric", z: "brigand", ")": "sapper", g: "courser",
};

/** Reads a board written the way the game writes them: ranks from the top, White in capitals and gaps as numbers. */
export function parse(layout: string): Piece[] {
  const pieces: Piece[] = [];
  layout.split("/").forEach((rank, row) => {
    let x = 0;
    for (const letter of rank) {
      if (/\d/.test(letter)) { x += Number(letter); continue; }
      const side = letter === "*" ? "neutral" : /[A-Z^]/.test(letter) ? "white" : "black";
      pieces.push({ id: pieces.length, kind: letter === "*" ? "peasant" : LETTERS[letter.toLowerCase()], side, square: (7 - row) * 8 + x++ });
    }
  });
  return pieces;
}

/** Whichever piece this one moves like for now, because of who is beside it. */
export function movesLike(piece: Piece, pieces: Piece[]): "queen" | "rook" | null {
  const beside = (other: Piece) => !other.taken && other !== piece
    && Math.abs((other.square & 7) - (piece.square & 7)) <= 1 && Math.abs((other.square >> 3) - (piece.square >> 3)) <= 1;
  if (piece.kind === "steward") return pieces.some((other) => other.kind === "king" && beside(other)) ? "queen" : null;
  if (piece.kind === "duke" || piece.kind === "prince") return pieces.some((other) => other.side === piece.side && beside(other)) ? "rook" : null;
  return null;
}

/** Everywhere a piece can go, whoever's turn it is. */
export function movesFrom(piece: Piece, pieces: Piece[], start: Piece[]): Move[] {
  const moves: Move[] = [];
  const board: (Piece | undefined)[] = [];
  for (const other of pieces) if (!other.taken) board[other.square] = other;
  const fromX = piece.square & 7, fromY = piece.square >> 3;
  const up = piece.side === "black" ? -1 : 1;

  const onBoard = (dx: number, dy: number) => ((fromX + dx) | (fromY + dy)) >= 0 && ((fromX + dx) | (fromY + dy)) < 8;
  const square = (dx: number, dy: number) => (fromY + dy) * 8 + fromX + dx;
  const on = (dx: number, dy: number) => (onBoard(dx, dy) ? board[square(dx, dy)] : undefined);
  const empty = (dx: number, dy: number) => onBoard(dx, dy) && !on(dx, dy);
  const enemy = (dx: number, dy: number) => { const other = on(dx, dy); return other?.side !== piece.side ? other : undefined; };
  const add = (dx: number, dy: number, how: Move["how"] = "step", takes?: Piece) => moves.push({ to: square(dx, dy), how, takes });

  const go = (dx: number, dy: number) => { if (empty(dx, dy)) add(dx, dy); };
  const take = (dx: number, dy: number) => { const other = enemy(dx, dy); if (other) add(dx, dy, "step", other); };
  const point = (dx: number, dy: number) => { go(dx, dy); take(dx, dy); };
  const points = (steps: Step[], times = 1) => steps.forEach(([dx, dy]) => point(dx * times, dy * times));
  const line = (dx: number, dy: number) => {
    let n = 1;
    for (; empty(dx * n, dy * n); n++) add(dx * n, dy * n);
    take(dx * n, dy * n);
  };
  const lines = (steps: Step[]) => steps.forEach(([dx, dy]) => line(dx, dy));
  /** Over an unbroken line of pieces that starts right beside it, to the empty square after the last one. */
  const vault = (dx: number, dy: number) => {
    let n = 1;
    while (on(dx * n, dy * n)) n++;
    if (n > 1) go(dx * n, dy * n);
  };
  const swapWith = (kind: string) => {
    const other = pieces.find((one) => !one.taken && one.kind === kind && one.side === piece.side);
    if (other) moves.push({ to: other.square, how: "swap" });
  };

  switch (piece.kind) {
    case "king": points(AROUND); break;
    case "queen": lines(AROUND); break;
    case "steward":
      if (movesLike(piece, pieces)) { lines(AROUND); break; }
      point(0, 1); point(0, -1); points(DIAGONAL); line(1, 0); line(-1, 0);
      break;
    case "archer":
      AROUND.forEach(([dx, dy]) => go(dx, dy));
      STRAIGHT.forEach(([dx, dy]) => {
        let n = 1;
        while (empty(dx * n, dy * n)) n++;
        const other = enemy(dx * n, dy * n);
        if (n > 1 && other) add(dx * n, dy * n, "shot", other);
      });
      break;
    case "wizard": lines(STRAIGHT); swapWith("witch"); break;
    case "witch": lines(DIAGONAL); swapWith("wizard"); break;
    case "berserker":
      if (piece.tired) { points(AROUND); break; }
      line(0, up); line(1, 0); line(-1, 0); line(1, -up); line(-1, -up);
      break;
    case "noble":
      points(AROUND);
      AROUND.forEach(([dx, dy]) => {
        const other = on(dx, dy);
        // Not with a piece that would end up on a colour it can never leave
        if (other?.side === piece.side && other.kind !== "jouster" && other.kind !== "courser") add(dx, dy, "swap");
      });
      break;
    case "crusader":
      go(1, 0); go(-1, 0); go(1, up); go(-1, up); point(0, up);
      if (empty(0, up)) point(0, 2 * up);
      break;
    case "jesus": points(AROUND); points(AROUND, 2); points([[1, 2], [-1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, 1], [-2, -1]]); break;
    case "lancer":
      take(1, up); take(-1, up);
      if (empty(1, up)) take(2, 2 * up);
      if (empty(-1, up)) take(-2, 2 * up);
      go(0, up);
      if (empty(0, up)) go(0, 2 * up);
      break;
    case "fool": points(AROUND); AROUND.forEach(([dx, dy]) => vault(dx, dy)); break;
    case "duke": if (movesLike(piece, pieces)) lines(STRAIGHT); else points(STRAIGHT); points(DIAGONAL); break;
    case "prince": if (movesLike(piece, pieces)) lines(STRAIGHT); else points(DIAGONAL); break;
    case "squire": points(AROUND); points(STRAIGHT, 2); break;
    case "archbishop": lines(DIAGONAL); go(0, up); break;
    case "jouster": STRAIGHT.forEach(([dx, dy]) => line(dx * 2, dy * 2)); points(DIAGONAL); break;
    case "cleric": points(DIAGONAL); points([[1, 2 * up], [-1, 2 * up], [2, -up], [-2, -up]]); break;
    case "brigand":
      for (const dx of [1, -1]) { const other = enemy(dx, 0); if (other && empty(dx, up)) add(dx, up, "step", other); }
      go(0, up);
      if (piece.square === start[piece.id].square && empty(0, up)) go(0, 2 * up);
      break;
    case "sapper": take(1, up); take(-1, up); go(0, up); vault(0, up); break;
    case "courser": points(STRAIGHT, 2); points(DIAGONAL); break;
    case "peasant": AROUND.forEach(([dx, dy]) => go(dx, dy)); break;
  }
  return moves;
}

const FAR_SIDE: Record<string, string> = { crusader: "jesus", lancer: "queen", brigand: "queen", sapper: "queen" };

/** The board after a move. Pieces keep their places in the list, so they can be seen to move. */
export function play(pieces: Piece[], mover: Piece, move: Move): Piece[] {
  return pieces.map((piece) => {
    if (piece.id === mover.id) {
      const square = move.how === "shot" ? piece.square : move.to;
      const farSide = square >> 3 === (piece.side === "black" ? 0 : 7);
      return {
        ...piece,
        square,
        kind: (farSide && FAR_SIDE[piece.kind]) || piece.kind,
        tired: piece.kind === "berserker" && move.takes ? 2 : Math.max(0, (piece.tired ?? 0) - 1),
      };
    }
    if (piece.id === move.takes?.id) return { ...piece, taken: true };
    if (move.how === "swap" && !piece.taken && piece.square === move.to) return { ...piece, square: mover.square };
    // A turn of its own side's is a turn's rest
    return piece.tired && piece.side === mover.side ? { ...piece, tired: piece.tired - 1 } : piece;
  });
}
