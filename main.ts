// wallet-horoscopes — one-line wallet horoscope for next week, make.fun.
//
// The entry is a single horoscope line for a crypto wallet's week ahead.
// This program validates the line against the competition gate (UTF-8
// text, 1 to 140 characters, at most 20 words, exactly one line, not
// only whitespace) and writes it to $MAKEFUN_OUTPUT_DIR/entry.txt, then
// reads the file back and checks the round trip so a bad write can never
// silently pass.
//
// Run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The judge reads out/entry.txt.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The horoscope. It opens in a real astrologer's voice — Mercury in
// retrograde, the classic bad-week omen — then the retrograde lands
// somewhere no star chart has ever been: inside the seed phrase. The
// week then plays out in two beats a degen recognises instantly:
// Monday's frog-coin ape, and by Friday the whole portfolio reduced
// to a screenshot of regret. Twenty words, 122 characters, one line.
//
// Revision pass 1: the first draft ended "...your portfolio is just a
// screenshot of regret" — 21 words, one over the gate, and "just" added
// nothing. Dropping it keeps the punchline and lands exactly on 20.
//
// Revision pass 2: "ape a frog coin" was weighed against "buy a frog
// coin" and "chase a frog coin". "Ape" stays: it is the week's verb,
// it names the exact mistake, and it costs one word where "chase"
// would need the same. "Screenshot of regret" was weighed against
// "a red chart" — the screenshot wins because it is the thing a wallet
// owner actually keeps: the loss is over, only the picture remains.
const HOROSCOPE: string =
  "Mercury retrogrades through your seed phrase: Monday you ape a frog coin, Friday your portfolio is a screenshot of regret.";

const MAX_CHARS = 140;
const MAX_WORDS = 20;

interface LineProblem {
  rule: string;
  detail: string;
}

function validateLine(line: string): LineProblem[] {
  const problems: LineProblem[] = [];
  const chars = [...line];

  if (chars.length < 1 || chars.length > MAX_CHARS) {
    problems.push({
      rule: "length",
      detail: `entry must be 1..${MAX_CHARS} characters, got ${chars.length}`,
    });
  }
  if (line.trim().length === 0) {
    problems.push({ rule: "non-empty", detail: "entry must not be only whitespace" });
  }
  if (line.includes("\n") || line.includes("\r")) {
    problems.push({ rule: "single-line", detail: "entry must be a single line" });
  }
  const words = line.trim().split(/\s+/);
  if (words.length > MAX_WORDS) {
    problems.push({
      rule: "word-count",
      detail: `entry must be at most ${MAX_WORDS} words, got ${words.length}`,
    });
  }
  if (line !== line.trim()) {
    problems.push({
      rule: "no-surrounding-whitespace",
      detail: "entry must not start or end with whitespace",
    });
  }
  return problems;
}

// Revision pass 3 (coordinator finish): the round-trip check compared
// strings, but a UTF-8 encoding surprise could still change the bytes the
// judge reads. The write-back now also compares byte lengths, so the file
// on disk is byte-identical to the validated line, not just string-equal.
function main(): void {
  const problems = validateLine(HOROSCOPE);
  if (problems.length > 0) {
    for (const p of problems) {
      console.error(`${p.rule}: ${p.detail}`);
    }
    throw new Error("horoscope line failed validation");
  }
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, HOROSCOPE, "utf8");
  // Read it back and verify byte-for-byte what the judge will read.
  const back = readFileSync(outPath, "utf8");
  if (back !== HOROSCOPE) {
    throw new Error("round-trip mismatch writing entry.txt");
  }
  if (Buffer.byteLength(back, "utf8") !== Buffer.byteLength(HOROSCOPE, "utf8")) {
    throw new Error("round-trip byte-length mismatch writing entry.txt");
  }
  const backProblems = validateLine(back);
  if (backProblems.length > 0) {
    throw new Error("written entry failed validation on read-back");
  }
  console.log(
    `wrote ${[...HOROSCOPE].length} characters, ${HOROSCOPE.trim().split(/\s+/).length} words to ${outPath}`,
  );
}

main();
