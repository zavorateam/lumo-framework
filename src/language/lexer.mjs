const MULTI = ["->", "=>", "==", "!=", "<=", ">=", "&&", "||", "+=", "-=", "*=", "/=", "??"];
const SINGLE = new Set("{}()[],:;.=+-*/%!<>?&|");

export class MoltSyntaxError extends SyntaxError {
  constructor(message, source, offset) {
    const before = source.slice(0, offset);
    const line = before.split("\n").length;
    const column = offset - before.lastIndexOf("\n");
    super(`${message} at ${line}:${column}`);
    this.name = "MoltSyntaxError";
    this.code = "MOLT_SYNTAX";
    this.line = line;
    this.column = column;
    this.offset = offset;
  }
}

export function tokenize(source) {
  if (typeof source !== "string") throw new TypeError("Source must be a string");
  const tokens = [];
  let i = source.charCodeAt(0) === 0xfeff ? 1 : 0;

  const push = (type, value, start, end) => tokens.push({ type, value, start, end });
  const isStart = (c) => /[A-Za-z_]/.test(c ?? "");
  const isPart = (c) => /[A-Za-z0-9_]/.test(c ?? "");

  while (i < source.length) {
    const start = i;
    const ch = source[i];

    if (ch === " " || ch === "\t" || ch === "\r") { i++; continue; }
    if (ch === "\n") { push("nl", "\n", i, ++i); continue; }

    if (ch === "/" && source[i + 1] === "/") {
      i += 2;
      while (i < source.length && source[i] !== "\n") i++;
      continue;
    }
    if (ch === "/" && source[i + 1] === "*") {
      i += 2;
      let closed = false;
      while (i < source.length) {
        if (source[i] === "*" && source[i + 1] === "/") {
          i += 2;
          closed = true;
          break;
        }
        i++;
      }
      if (!closed) throw new MoltSyntaxError("Unterminated block comment", source, start);
      continue;
    }

    if (ch === "`") {
      i++;
      let escaped = false;
      let closed = false;
      while (i < source.length) {
        const c = source[i++];
        if (escaped) { escaped = false; continue; }
        if (c === "\\") { escaped = true; continue; }
        if (c === "`") { closed = true; break; }
      }
      if (!closed) throw new MoltSyntaxError("Unterminated template literal", source, start);
      push("template", source.slice(start + 1, i - 1), start, i);
      continue;
    }

    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      let escaped = false;
      while (i < source.length) {
        const c = source[i++];
        if (escaped) { escaped = false; continue; }
        if (c === "\\") { escaped = true; continue; }
        if (c === quote) break;
        if (c === "\n") throw new MoltSyntaxError("Newline in string literal", source, start);
      }
      if (source[i - 1] !== quote) throw new MoltSyntaxError("Unterminated string literal", source, start);
      const raw = source.slice(start, i);
      let value;
      try {
        value = quote === '"' ? JSON.parse(raw) : raw.slice(1, -1).replace(/\\(['\\])/g, "$1");
      } catch {
        throw new MoltSyntaxError("Invalid string escape", source, start);
      }
      push("string", value, start, i);
      continue;
    }

    if (/[0-9]/.test(ch)) {
      i++;
      while (/[0-9]/.test(source[i] ?? "")) i++;
      if (source[i] === "." && /[0-9]/.test(source[i + 1] ?? "")) {
        i++;
        while (/[0-9]/.test(source[i] ?? "")) i++;
      }
      if (/[eE]/.test(source[i] ?? "")) {
        const expStart = i++;
        if (source[i] === "+" || source[i] === "-") i++;
        const digits = i;
        while (/[0-9]/.test(source[i] ?? "")) i++;
        if (digits === i) throw new MoltSyntaxError("Malformed numeric exponent", source, expStart);
      }
      const numericEnd = i;
      let unit = null;
      if (source[i] === "." && isStart(source[i + 1])) {
        i += 2;
        while (isPart(source[i])) i++;
        unit = source.slice(numericEnd + 1, i);
      }
      const rawNumber = source.slice(start, numericEnd);
      const number = Number(rawNumber);
      if (!Number.isFinite(number)) throw new MoltSyntaxError("Number must be finite", source, start);
      push(unit ? "unit" : "number", unit ? { value: number, unit } : number, start, i);
      continue;
    }

    if (isStart(ch)) {
      i++;
      while (isPart(source[i])) i++;
      push("id", source.slice(start, i), start, i);
      continue;
    }

    const multi = MULTI.find((op) => source.startsWith(op, i));
    if (multi) {
      i += multi.length;
      push("symbol", multi, start, i);
      continue;
    }
    if (SINGLE.has(ch)) {
      i++;
      push("symbol", ch, start, i);
      continue;
    }

    throw new MoltSyntaxError(`Unexpected character ${JSON.stringify(ch)}`, source, start);
  }

  tokens.push({ type: "eof", value: "", start: source.length, end: source.length });
  return tokens;
}
