const MULTI = ["->", "=>", "==", "!=", "<=", ">=", "&&", "||", "+=", "-=", "*=", "/=", "??"];
const SINGLE = new Set("{}()[],:;.=+-*/%!<>?&|");

export class MoltSyntaxError extends SyntaxError {
  constructor(message, source, offset) {
    const before = source.slice(0, offset);
    const line = before.split("\n").length;
    const column = offset - before.lastIndexOf("\n");
    super(message + " at " + line + ":" + column);
    this.name = "MoltSyntaxError";
    this.code = "MOLT_SYNTAX";
    this.line = line;
    this.column = column;
    this.offset = offset;
  }
}

function findBodyClose(source, openIndex) {
  let depth = 0;
  let quote = null;
  let escaped = false;
  let lineComment = false;
  let blockComment = false;

  for (let i = openIndex; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];

    if (lineComment) {
      if (ch === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      if (ch === "*" && next === "/") { blockComment = false; i++; }
      continue;
    }
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (ch === "\\") { escaped = true; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "/" && next === "/") { lineComment = true; i++; continue; }
    if (ch === "/" && next === "*") { blockComment = true; i++; continue; }
    if (ch === "'" && /[A-Za-z0-9]/.test(source[i - 1] ?? "") && /[A-Za-z0-9]/.test(next ?? "")) {
      // Apostrophes inside raw HTML text are not MOLT string delimiters.
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "\`") { quote = ch; continue; }

    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

export function tokenize(source) {
  if (typeof source !== "string") throw new TypeError("Source must be a string");

  const tokens = [];
  let i = source.charCodeAt(0) === 0xfeff ? 1 : 0;
  let braceDepth = 0;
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

    if (ch === "\`") {
      i++;
      let escaped = false;
      let closed = false;
      while (i < source.length) {
        const c = source[i++];
        if (escaped) { escaped = false; continue; }
        if (c === "\\") { escaped = true; continue; }
        if (c === "\`") { closed = true; break; }
      }
      if (!closed) throw new MoltSyntaxError("Unterminated template literal", source, start);
      push("template", source.slice(start + 1, i - 1), start, i);
      continue;
    }

    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      let escaped = false;
      let closed = false;
      while (i < source.length) {
        const c = source[i++];
        if (escaped) { escaped = false; continue; }
        if (c === "\\") { escaped = true; continue; }
        if (c === quote) { closed = true; break; }
        if (c === "\n") throw new MoltSyntaxError("Newline in string literal", source, start);
      }
      if (!closed) throw new MoltSyntaxError("Unterminated string literal", source, start);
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
        const exponentStart = i++;
        if (source[i] === "+" || source[i] === "-") i++;
        const digits = i;
        while (/[0-9]/.test(source[i] ?? "")) i++;
        if (digits === i) throw new MoltSyntaxError("Malformed numeric exponent", source, exponentStart);
      }

      const numericEnd = i;
      let unit = null;
      if (source[i] === "." && isStart(source[i + 1])) {
        i += 2;
        while (isPart(source[i])) i++;
        unit = source.slice(numericEnd + 1, i);
      }
      const number = Number(source.slice(start, numericEnd));
      if (!Number.isFinite(number)) throw new MoltSyntaxError("Number must be finite", source, start);
      push(unit ? "unit" : "number", unit ? { value: number, unit } : number, start, i);
      continue;
    }

    if (isStart(ch)) {
      i++;
      while (isPart(source[i])) i++;
      const identifier = source.slice(start, i);

      // body is a lexical boundary: its contents are authored HTML, not MOLT tokens.
      if (identifier === "body" && braceDepth === 0) {
        let open = i;
        while (/[ \t\r\n]/.test(source[open] ?? "")) open++;
        if (source[open] === "{") {
          const close = findBodyClose(source, open);
          if (close < 0) throw new MoltSyntaxError("Unterminated body block", source, start);
          push("id", "body", start, i);
          push("bodyblock", source.slice(open + 1, close), open + 1, close);
          i = close + 1;
          continue;
        }
      }

      push("id", identifier, start, i);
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
      if (ch === "{") braceDepth++;
      else if (ch === "}") braceDepth = Math.max(0, braceDepth - 1);
      push("symbol", ch, start, i);
      continue;
    }

    throw new MoltSyntaxError("Unexpected character " + JSON.stringify(ch), source, start);
  }

  tokens.push({ type: "eof", value: "", start: source.length, end: source.length });
  return tokens;
}
