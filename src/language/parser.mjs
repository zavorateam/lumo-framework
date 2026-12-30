import { MoltSyntaxError, tokenize } from "./lexer.mjs";

const PRECEDENCE = new Map([
  ["=", 1], ["+=", 1], ["-=", 1],
  ["||", 2], ["??", 2], ["&&", 3],
  ["==", 4], ["!=", 4],
  ["<", 5], ["<=", 5], [">", 5], [">=", 5],
  ["+", 6], ["-", 6], ["*", 7], ["/", 7], ["%", 7]
]);

class Parser {
  constructor(source, tokens = tokenize(source)) {
    this.source = source;
    this.tokens = tokens;
    this.i = 0;
  }
  get current() { return this.tokens[this.i]; }
  peek(offset = 1) { return this.tokens[this.i + offset] || this.tokens[this.tokens.length - 1]; }
  is(value) { return this.current.value === value; }
  isType(type) { return this.current.type === type; }
  isId(value) { return this.isType("id") && this.is(value); }
  error(message, token = this.current) { throw new MoltSyntaxError(message, this.source, token.start); }
  advance() { const token = this.current; if (token.type !== "eof") this.i++; return token; }
  match(value) { if (!this.is(value)) return false; this.advance(); return true; }
  expect(value) {
    if (!this.is(value)) this.error('Expected "' + value + '", got "' + (this.current.value || "end of file") + '"');
    return this.advance();
  }
  expectId(value) {
    if (!this.isType("id") || (value && !this.is(value))) this.error(value ? 'Expected keyword "' + value + '"' : "Expected identifier");
    return this.advance();
  }
  expectType(type) {
    if (!this.isType(type)) this.error("Expected " + type + ', got "' + this.current.value + '"');
    return this.advance();
  }
  parseName() { return this.expectId().value; }
  skipNL() { while (this.isType("nl") || this.is(";")) this.advance(); }
  skipInlineNL() { while (this.isType("nl")) this.advance(); }
  expectLineEnd() {
    if (!this.isType("nl") && !this.is(";") && !this.is("}") && !this.isType("eof")) {
      this.error("Expected end of declaration");
    }
    this.skipNL();
  }

  parse() {
    this.skipNL();
    this.expect("<");
    this.expect("!");
    this.expectId("DOCTYPE");
    this.expectId("ztmf");
    const versionToken = this.expectType("number");
    const versionText = this.source.slice(versionToken.start, versionToken.end);
    this.expect(">");
    if (!/^\d+\.\d+$/.test(versionText)) this.error('Expected ZTMF version in the form "1.0"', versionToken);
    if (versionText !== "1.0") this.error("Unsupported ZTMF source version " + versionText, versionToken);
    const ast = {
      type: "ZtmfProgram", format: "ztmf", version: versionText, language: "MOLT",
      imports: [], meta: {}, state: {}, functions: [], tasks: [], structs: [], enums: [],
      body: { html: "", components: [] }
    };
    let sawBody = false;
    while (!this.isType("eof")) {
      this.skipNL();
      if (this.isType("eof")) break;
      if (this.isId("use")) ast.imports.push(...this.parseUse());
      else if (this.isId("meta")) ast.meta = Object.assign(ast.meta, this.parseMeta());
      else if (this.isId("let")) this.parseGlobalLet(ast);
      else if (this.isId("fn")) ast.functions.push(this.parseCallable("fn"));
      else if (this.isId("task")) ast.tasks.push(this.parseCallable("task"));
      else if (this.isId("struct")) ast.structs.push(this.parseStruct());
      else if (this.isId("enum")) ast.enums.push(this.parseEnum());
      else if (this.isId("body")) {
        if (sawBody) this.error("Only one body block is allowed");
        ast.body = this.parseBody();
        sawBody = true;
      } else this.error('Unknown top-level declaration "' + this.current.value + '"');
    }
    if (!sawBody) this.error("A ZTMF document must contain one body block", this.tokens[this.tokens.length - 1]);
    return ast;
  }
  parseUse() {
    this.expectId("use");
    let kind = "module";
    if (this.isId("component") || this.isId("module")) kind = this.advance().value;
    const imports = [];
    while (!this.isType("nl") && !this.isType("eof")) {
      const name = this.parseName();
      let from = null;
      if (this.match("from")) from = this.expectType("string").value;
      imports.push({ kind, name, from });
      if (!this.match(",")) break;
    }
    this.expectLineEnd();
    return imports;
  }

  parseMeta() {
    this.expectId("meta");
    this.expect("{");
    const meta = {};
    this.skipNL();
    while (!this.is("}") && !this.isType("eof")) {
      const key = this.parseName();
      this.expect("=");
      const value = this.parseLiteralValue();
      if (Object.hasOwn(meta, key)) this.error('Duplicate metadata key "' + key + '"');
      meta[key] = value;
      this.expectLineEnd();
    }
    this.expect("}");
    this.skipNL();
    return meta;
  }

  parseLiteralValue() {
    const t = this.current;
    if (t.type === "string" || t.type === "number" || t.type === "unit") {
      this.advance();
      return t.value;
    }
    if (this.isId("true") || this.isId("false")) { this.advance(); return t.value === "true"; }
    if (this.isId("null")) { this.advance(); return null; }
    if (t.type === "id") { this.advance(); return t.value; }
    this.error("Metadata values must be string, number, unit, boolean or null");
  }

  parseGlobalLet(ast) {
    this.expectId("let");
    const name = this.parseName();
    if (Object.hasOwn(ast.state, name)) this.error('Duplicate state variable "' + name + '"');
    let declaredType = null;
    if (this.match(":")) declaredType = this.parseTypeUntil(["="]);
    this.expect("=");
    const value = this.parseExpression();
    ast.state[name] = { value, declaredType };
    this.expectLineEnd();
  }

  parseTypeUntil(stops) {
    const start = this.i;
    let angle = 0;
    while (!this.isType("eof")) {
      const v = this.current.value;
      if (angle === 0 && stops.includes(v)) break;
      if (v === "<") angle++;
      if (v === ">") angle = Math.max(0, angle - 1);
      if (this.isType("nl") && angle === 0) break;
      this.advance();
    }
    if (start === this.i) this.error("Expected type annotation");
    return this.tokens.slice(start, this.i).map((t) => t.value).join("");
  }

  parseCallable(kind) {
    const start = this.expectId(kind);
    const name = this.parseName();
    this.expect("(");
    const params = [];
    this.skipInlineNL();
    while (!this.is(")") && !this.isType("eof")) {
      const token = this.expectType("id");
      const param = { name: token.value, type: null };
      if (this.match(":")) param.type = this.parseTypeUntil([",", ")"]);
      params.push(param);
      if (!this.match(",")) break;
      this.skipInlineNL();
    }
    this.skipInlineNL();
    this.expect(")");
    let returnType = null;
    if (this.match("->")) returnType = this.parseTypeUntil(["{"]);
    const body = this.parseBlock();
    return {
      type: kind === "task" ? "TaskDeclaration" : "FunctionDeclaration",
      name, params, returnType, body,
      loc: { start: start.start, end: this.tokens[this.i - 1].end }
    };
  }

  parseStruct() {
    this.expectId("struct");
    const name = this.parseName();
    this.expect("{");
    const fields = [];
    this.skipNL();
    while (!this.is("}") && !this.isType("eof")) {
      const field = this.parseName();
      this.expect(":");
      const type = this.parseTypeUntil([",", "}"]);
      fields.push({ name: field, type });
      if (!this.match(",")) this.skipNL();
      else this.skipNL();
    }
    this.expect("}");
    this.skipNL();
    return { type: "StructDeclaration", name, fields };
  }

  parseEnum() {
    this.expectId("enum");
    const name = this.parseName();
    this.expect("{");
    const variants = [];
    this.skipNL();
    while (!this.is("}") && !this.isType("eof")) {
      const variant = this.parseName();
      const payload = [];
      if (this.match("(")) {
        this.skipInlineNL();
        while (!this.is(")") && !this.isType("eof")) {
          payload.push(this.parseTypeUntil([",", ")"]));
          if (!this.match(",")) break;
          this.skipInlineNL();
        }
        this.skipInlineNL();
        this.expect(")");
      }
      variants.push({ name: variant, payload });
      if (!this.match(",")) this.skipNL();
      else this.skipNL();
    }
    this.expect("}");
    this.skipNL();
    return { type: "EnumDeclaration", name, variants };
  }

  parseBlock() {
    this.expect("{");
    const statements = [];
    this.skipNL();
    while (!this.is("}") && !this.isType("eof")) {
      statements.push(this.parseStatement());
      this.skipNL();
    }
    this.expect("}");
    return { type: "BlockStatement", body: statements };
  }

  parseStatement() {
    if (this.isId("let")) {
      this.advance();
      const name = this.parseName();
      let declaredType = null;
      if (this.match(":")) declaredType = this.parseTypeUntil(["="]);
      this.expect("=");
      const value = this.parseExpression();
      this.expectLineEnd();
      return { type: "VariableDeclaration", name, declaredType, value };
    }
    if (this.isId("return")) {
      this.advance();
      const value = this.isType("nl") || this.is("}") || this.is(";") ? null : this.parseExpression();
      this.expectLineEnd();
      return { type: "ReturnStatement", value };
    }
    if (this.isId("if")) {
      this.advance();
      const test = this.match("(") ? this.parseParenExpression() : this.parseExpression();
      const consequent = this.parseBlock();
      let alternate = null;
      this.skipNL();
      if (this.isId("else")) {
        this.advance();
        alternate = this.isId("if") ? this.parseStatement() : this.parseBlock();
      }
      return { type: "IfStatement", test, consequent, alternate };
    }
    if (this.isId("while")) {
      this.advance();
      const test = this.match("(") ? this.parseParenExpression() : this.parseExpression();
      return { type: "WhileStatement", test, body: this.parseBlock() };
    }
    if (this.isId("loop")) {
      this.advance();
      return { type: "LoopStatement", body: this.parseBlock() };
    }
    if (this.isId("await")) {
      this.advance();
      const argument = this.parseExpression();
      this.expectLineEnd();
      return { type: "AwaitStatement", argument };
    }
    if (this.isId("break") || this.isId("continue")) {
      const type = this.advance().value === "break" ? "BreakStatement" : "ContinueStatement";
      this.expectLineEnd();
      return { type };
    }
    if (this.isId("match")) {
      const expression = this.parseMatch();
      this.expectLineEnd();
      return { type: "ExpressionStatement", expression };
    }
    const expression = this.parseExpression();
    this.expectLineEnd();
    return { type: "ExpressionStatement", expression };
  }

  parseParenExpression() {
    this.skipInlineNL();
    const expression = this.parseExpression();
    this.skipInlineNL();
    this.expect(")");
    return expression;
  }

  parseMatch() {
    this.expectId("match");
    const discriminant = this.parseExpression();
    this.expect("{");
    const cases = [];
    this.skipNL();
    while (!this.is("}") && !this.isType("eof")) {
      const token = this.current;
      let pattern;
      if (token.type === "id" && token.value === "_") {
        this.advance();
        pattern = { type: "WildcardPattern" };
      } else if (token.type === "string" || token.type === "number") {
        this.advance();
        pattern = { type: "LiteralPattern", value: token.value };
      } else if (token.type === "id") {
        this.advance();
        pattern = { type: "IdentifierPattern", name: token.value };
      } else this.error("Unsupported match pattern");
      this.expect("=>");
      const value = this.is("{") ? this.parseBlock() : this.parseExpression();
      cases.push({ pattern, value });
      if (!this.match(",")) this.skipNL();
      else this.skipNL();
    }
    this.expect("}");
    return { type: "MatchExpression", discriminant, cases };
  }

  parseExpression(minPrecedence = 0) {
    let left = this.parseUnary();
    while (true) {
      if (this.is(".") && this.peek().type === "id") {
        this.advance();
        left = { type: "MemberExpression", object: left, property: this.advance().value };
        continue;
      }
      if (this.match("(")) {
        const args = [];
        this.skipInlineNL();
        while (!this.is(")") && !this.isType("eof")) {
          args.push(this.parseExpression());
          if (!this.match(",")) break;
          this.skipInlineNL();
        }
        this.skipInlineNL();
        this.expect(")");
        left = { type: "CallExpression", callee: left, arguments: args };
        continue;
      }
      if (this.match("?")) {
        if (minPrecedence > 1) { this.i--; break; }
        const consequent = this.parseExpression();
        this.expect(":");
        const alternate = this.parseExpression(1);
        left = { type: "ConditionalExpression", test: left, consequent, alternate };
        continue;
      }
      const op = this.current.value;
      const precedence = PRECEDENCE.get(op);
      if (precedence === undefined || precedence < minPrecedence) break;
      this.advance();
      const right = this.parseExpression(precedence + (precedence === 1 ? 0 : 1));
      left = {
        type: precedence === 1 ? "AssignmentExpression" : "BinaryExpression",
        operator: op, left, right
      };
    }
    return left;
  }

  parseUnary() {
    if (["!", "-", "+"].includes(this.current.value)) {
      const operator = this.advance().value;
      return { type: "UnaryExpression", operator, argument: this.parseUnary() };
    }
    return this.parsePrimary();
  }

  parsePrimary() {
    const token = this.current;
    if (token.type === "string" || token.type === "number") {
      this.advance();
      return { type: "Literal", value: token.value };
    }
    if (token.type === "unit") {
      this.advance();
      return { type: "UnitLiteral", value: token.value.value, unit: token.value.unit };
    }
    if (this.isId("true") || this.isId("false") || this.isId("null")) {
      this.advance();
      return { type: "Literal", value: token.value === "null" ? null : token.value === "true" };
    }
    if (token.type === "id") {
      this.advance();
      return { type: "Identifier", name: token.value };
    }
    if (this.match("(")) return this.parseParenExpression();
    if (this.match("[")) {
      const elements = [];
      this.skipInlineNL();
      while (!this.is("]") && !this.isType("eof")) {
        elements.push(this.parseExpression());
        if (!this.match(",")) break;
        this.skipInlineNL();
      }
      this.skipInlineNL();
      this.expect("]");
      return { type: "ArrayExpression", elements };
    }
    if (this.match("{")) {
      const properties = [];
      this.skipInlineNL();
      while (!this.is("}") && !this.isType("eof")) {
        const keyToken = this.current;
        if (!["id", "string", "number"].includes(keyToken.type)) this.error("Expected an object key");
        this.advance();
        const key = String(keyToken.value);
        if (["__proto__", "prototype", "constructor"].includes(key)) this.error('Forbidden object key "' + key + '"', keyToken);
        const value = this.match(":") ? this.parseExpression() : { type: "Identifier", name: key };
        properties.push({ key, value });
        if (!this.match(",")) break;
        this.skipInlineNL();
      }
      this.skipInlineNL();
      this.expect("}");
      return { type: "ObjectExpression", properties };
    }
    this.error("Expected expression");
  }

  parseBody() {
    const bodyToken = this.expectId("body");
    const rawToken = this.expectType("bodyblock");
    const result = splitBody(rawToken.value, this.source, bodyToken.start);
    this.skipNL();
    return result;
  }

  findMatching(openIndex) {
    let depth = 0;
    for (let i = openIndex; i < this.tokens.length; i++) {
      if (this.tokens[i].value === "{") depth++;
      if (this.tokens[i].value === "}") {
        depth--;
        if (depth === 0) return i;
      }
    }
    this.error("Unclosed block", this.tokens[openIndex]);
  }
}

function splitTopLevel(source, delimiter = ",") {
  const parts = [];
  let start = 0, quote = null, escaped = false, round = 0, square = 0, curly = 0;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (ch === "\\") { escaped = true; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") { quote = ch; continue; }
    if (ch === "(") round++; else if (ch === ")") round--;
    else if (ch === "[") square++; else if (ch === "]") square--;
    else if (ch === "{") curly++; else if (ch === "}") curly--;
    else if (ch === delimiter && round === 0 && square === 0 && curly === 0) {
      parts.push(source.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(source.slice(start).trim());
  return parts.filter(Boolean);
}

function hasTopLevelColon(source) {
  let quote = null, escaped = false, round = 0, square = 0, curly = 0;
  for (const ch of source) {
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (ch === "\\") { escaped = true; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") { quote = ch; continue; }
    if (ch === "(") round++; else if (ch === ")") round--;
    else if (ch === "[") square++; else if (ch === "]") square--;
    else if (ch === "{") curly++; else if (ch === "}") curly--;
    else if (ch === ":" && round === 0 && square === 0 && curly === 0) return true;
  }
  return false;
}

function parseComponentPropsAst(source) {
  const text = source.trim();
  if (!text) return { type: "ObjectExpression", properties: [] };
  if (hasTopLevelColon(text)) {
    const parser = new Parser("{" + text + "}");
    const expression = parser.parseExpression();
    if (expression.type !== "ObjectExpression" || !parser.isType("eof")) {
      parser.error("Component properties must form an object");
    }
    return expression;
  }
  const values = splitTopLevel(text).map((part) => {
    if (/^[A-Za-z_][A-Za-z0-9_-]*-[A-Za-z0-9_-]+$/.test(part)) {
      return { type: "Literal", value: part };
    }
    const parser = new Parser(part);
    const expression = parser.parseExpression();
    if (!parser.isType("eof")) parser.error("Unexpected token in component property");
    return expression;
  });
  const keys = ["position", "target"];
  return {
    type: "ObjectExpression",
    properties: values.map((value, index) => ({key: keys[index] || "arg" + (index + 1), value}))
  };
}
function scanMatchingBrace(source, openIndex) {
  let depth = 0;
  let quote = null;
  let escaped = false;
  let lineComment = false;
  let blockComment = false;
  for (let i = openIndex; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];
    if (lineComment) { if (ch === "\n") lineComment = false; continue; }
    if (blockComment) { if (ch === "*" && next === "/") { blockComment = false; i++; } continue; }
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
    if (ch === '"' || ch === "'" || ch === "\`") { quote = ch; continue; }
    if (ch === "{") depth++;
    if (ch === "}" && --depth === 0) return i;
  }
  return -1;
}

function splitBody(raw, fullSource, offset) {
  let htmlSource = raw.trim();
  let remainder = htmlSource;
  let contContent = null;
  const contStart = htmlSource.search(/\bcont\s*\{/);
  if (contStart >= 0) {
    const open = htmlSource.indexOf("{", contStart);
    const close = scanMatchingBrace(htmlSource, open);
    if (close < 0) throw new MoltSyntaxError("Unclosed cont block", fullSource, offset + contStart);
    const before = htmlSource.slice(0, contStart).trim();
    contContent = htmlSource.slice(open + 1, close).trim();
    remainder = htmlSource.slice(close + 1).trim();
    htmlSource = [before, contContent].filter(Boolean).join("\n");
  }

  const componentMatch = remainder.match(/^components\s*=\s*([\s\S]*)$/);
  const components = [];
  if (componentMatch) {
    const list = componentMatch[1];
    let cursor = 0;
    while (cursor < list.length) {
      while (/[,\s]/.test(list[cursor] || "")) cursor++;
      if (cursor >= list.length) break;
      const match = list.slice(cursor).match(/^([A-Za-z_][A-Za-z0-9_]*)\s*\{/);
      if (!match) throw new MoltSyntaxError("Expected component name followed by a props block", fullSource, offset + raw.indexOf(list) + cursor);
      const name = match[1];
      const open = cursor + match[0].lastIndexOf("{");
      const close = scanMatchingBrace(list, open);
      if (close < 0) throw new MoltSyntaxError('Unclosed props block for component "' + name + '"', fullSource, offset + raw.indexOf(list) + open);
      const propsSource = list.slice(open + 1, close).trim();
      components.push({ name, propsSource, props: parseComponentPropsAst(propsSource) });
      cursor = close + 1;
      while (/\s/.test(list[cursor] || "")) cursor++;
      if (cursor < list.length && list[cursor] !== ",") {
        throw new MoltSyntaxError("Expected comma between components", fullSource, offset + raw.indexOf(list) + cursor);
      }
    }
  }
  if (componentMatch && contStart < 0) {
    const marker = htmlSource.search(/\bcomponents\s*=/);
    if (marker >= 0) htmlSource = htmlSource.slice(0, marker).trim();
  }
  return { html: htmlSource, components };
}

export function parseZtmf(source) {
  return new Parser(source).parse();
}

