// Bulk IBAN checksum validator (Node 22, standard library only).
// Reads /input/<id>.in, writes one "CC VALID|INVALID" line per input
// line to /output/<id>.out. Rule: strip spaces, upper-case; first two
// chars must be A-Z (else "XX INVALID"); valid iff length 15..34,
// /^[A-Z]{2}\d{2}[A-Z0-9]+$/ and the rearranged number is 1 mod 97.
// The mod-97 is folded digit by digit: fast, and no big integers needed.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const inName = readdirSync(inDir).find((f) => f.endsWith('.in'))!;
const text = readFileSync(join(inDir, inName), 'utf8');

function judge(raw: string): string {
  const s = raw.replace(/ /g, '').toUpperCase();
  const a = s.charCodeAt(0);
  const b = s.charCodeAt(1);
  if (!(a >= 65 && a <= 90 && b >= 65 && b <= 90)) return 'XX INVALID';
  const cc = s.slice(0, 2);
  const len = s.length;
  if (len < 15 || len > 34) return cc + ' INVALID';
  // shape: CC + 2 digits + alphanumerics
  const d0 = s.charCodeAt(2);
  const d1 = s.charCodeAt(3);
  if (d0 < 48 || d0 > 57 || d1 < 48 || d1 > 57) return cc + ' INVALID';
  let rem = 0;
  // rearranged: s[4..] then s[0..4]
  for (let pass = 0; pass < 2; pass++) {
    const from = pass === 0 ? 4 : 0;
    const to = pass === 0 ? len : 4;
    for (let i = from; i < to; i++) {
      const ch = s.charCodeAt(i);
      if (ch >= 48 && ch <= 57) {
        rem = (rem * 10 + (ch - 48)) % 97;
      } else if (ch >= 65 && ch <= 90) {
        const v = ch - 55; // A=10 .. Z=35, two digits
        rem = (rem * 10 + Math.floor(v / 10)) % 97;
        rem = (rem * 10 + (v % 10)) % 97;
      } else {
        return cc + ' INVALID';
      }
    }
  }
  return cc + (rem === 1 ? ' VALID' : ' INVALID');
}

const lines = text.split('\n');
if (lines.length && lines[lines.length - 1] === '') lines.pop();
const out = lines.map(judge).join('\n') + '\n';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, inName.replace(/\.in$/, '.out')), out);
