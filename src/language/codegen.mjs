function js(value) {
  return JSON.stringify(value);
}

function pad(level) { return "  ".repeat(level); }

export function emitExpression(expression) {
  switch (expression.type) {
    case "Literal": return js(expression.value);
    case "UnitLiteral": return "__moltUnit(" + js(expression.value) + ", " + js(expression.unit) + ")";
    case "Identifier": return expression.name;
    case "MemberExpression": return emitExpression(expression.object) + "." + expression.property;
    case "CallExpression": return emitExpression(expression.callee) + "(" + expression.arguments.map(emitExpression).join(", ") + ")";
    case "ArrayExpression": return "[" + expression.elements.map(emitExpression).join(", ") + "]";
    case "ObjectExpression":
      return "{" + expression.properties.map((p) => js(p.key) + ": " + emitExpression(p.value)).join(", ") + "}";
    case "UnaryExpression": return "(" + expression.operator + emitExpression(expression.argument) + ")";
    case "BinaryExpression": return "(" + emitExpression(expression.left) + " " + expression.operator + " " + emitExpression(expression.right) + ")";
    case "AssignmentExpression": return "(" + emitExpression(expression.left) + " " + expression.operator + " " + emitExpression(expression.right) + ")";
    case "ConditionalExpression":
      return "(" + emitExpression(expression.test) + " ? " + emitExpression(expression.consequent) + " : " + emitExpression(expression.alternate) + ")";
    case "MatchExpression": {
      const temp = "__moltMatchValue";
      const cases = expression.cases.map((item) => {
        const isDefault = item.pattern.type === "WildcardPattern";
        const label = item.pattern.type === "LiteralPattern" ? js(item.pattern.value) : js(item.pattern.name);
        const body = item.value.type === "BlockStatement"
          ? emitBlock(item.value, 3)
          : "return " + emitExpression(item.value) + ";";
        return (isDefault ? "default" : "case " + label) + ": { " + body + " }";
      }).join(" ");
      return "(() => { const " + temp + " = " + emitExpression(expression.discriminant) + "; switch (" + temp + ") { " + cases + " } })()";
    }
    default: throw new Error("Unsupported MOLT expression node: " + expression.type);
  }
}

export function emitStatement(statement, level = 1) {
  const p = pad(level);
  switch (statement.type) {
    case "VariableDeclaration": return p + "let " + statement.name + " = " + emitExpression(statement.value) + ";\n";
    case "ReturnStatement": return p + "return" + (statement.value ? " " + emitExpression(statement.value) : "") + ";\n";
    case "ExpressionStatement": return p + emitExpression(statement.expression) + ";\n";
    case "AwaitStatement": return p + "await " + emitExpression(statement.argument) + ";\n";
    case "BreakStatement": return p + "break;\n";
    case "ContinueStatement": return p + "continue;\n";
    case "IfStatement": {
      const consequent = emitBlock(statement.consequent, level);
      const alternate = !statement.alternate ? "" : statement.alternate.type === "IfStatement"
        ? " else " + emitStatement(statement.alternate, level).trimStart()
        : " else " + emitBlock(statement.alternate, level);
      return p + "if (" + emitExpression(statement.test) + ") " + consequent.trimStart() + alternate + "\n";
    }
    case "WhileStatement": return p + "while (" + emitExpression(statement.test) + ") " + emitBlock(statement.body, level).trimStart() + "\n";
    case "LoopStatement": return p + "while (true) " + emitBlock(statement.body, level).trimStart() + "\n";
    default: throw new Error("Unsupported MOLT statement node: " + statement.type);
  }
}

export function emitBlock(block, level = 1) {
  if (block.type !== "BlockStatement") throw new TypeError("Expected BlockStatement");
  const inner = block.body.map((statement) => emitStatement(statement, level + 1)).join("");
  return "{\n" + inner + pad(level) + "}";
}

export function emitFunctions(ast) {
  const declarations = [];
  for (const struct of ast.structs) {
    const fields = struct.fields.map((field) => "  " + field.name + ": null").join(",\n");
    declarations.push("export const " + struct.name + " = Object.freeze({\n" + fields + "\n});\n");
  }
  for (const enumeration of ast.enums) {
    const variants = enumeration.variants.map((variant) => variant.name + ": " + js(variant.name)).join(", ");
    declarations.push("export const " + enumeration.name + " = Object.freeze({ " + variants + " });\n");
  }
  const functions = ast.functions.map((fn) =>
    "export function " + fn.name + "(" + fn.params.map((p) => p.name).join(", ") + ") " + emitBlock(fn.body, 0) + "\n");
  const tasks = ast.tasks.map((task) => {
    const params = task.params.map((p) => p.name);
    const body = task.body.body.map((statement) => emitStatement(statement, 1)).join("");
    return "export async function " + task.name + "(" + [...params, "__moltTaskContext = {}"].join(", ") + ") {\n" +
      "  const task = __moltTaskContext;\n" + body + "}\n";
  });
  const taskNames = "export const __moltTaskNames = Object.freeze(" + js(ast.tasks.map((task) => task.name)) + ");\n";
  const functionNames = "export const __moltFunctionNames = Object.freeze(" + js(ast.functions.map((fn) => fn.name)) + ");\n";
  const componentProps = ast.body.components.map((component) =>
    js(component.name) + ": " + emitExpression(component.props || { type: "ObjectExpression", properties: [] })
  );
  const propsResolver = "export function __moltResolveComponentProps(state, context = {}) {\n  return { " +
    componentProps.join(", ") + " };\n}\n";
  const helpers =
    "const __moltUnit = (value, unit) => Object.freeze({ value, unit });\n" +
    "const __moltMilliseconds = (duration) => {\n" +
    "  if (typeof duration === \"number\") return duration;\n" +
    "  if (!duration || typeof duration !== \"object\") throw new TypeError(\"Expected a time unit\");\n" +
    "  const scale = { ns: 0.000001, us: 0.001, ms: 1, s: 1000, min: 60000, h: 3600000 };\n" +
    "  if (!Object.hasOwn(scale, duration.unit)) throw new TypeError(\"Unsupported time unit: \" + duration.unit);\n" +
    "  return duration.value * scale[duration.unit];\n" +
    "};\n" +
    "export const delay = (duration) => new Promise((resolve) => setTimeout(resolve, __moltMilliseconds(duration)));\n";
  return [helpers, ...declarations, ...functions, ...tasks, taskNames, functionNames, propsResolver].join("\n");
}

export function emitInitialState(ast) {
  const state = {};
  for (const [name, entry] of Object.entries(ast.state)) {
    if (!isLiteralTree(entry.value)) {
      throw new Error("Global state " + JSON.stringify(name) + " must use a literal initializer in ZTMF 1.0");
    }
    state[name] = literalValue(entry.value);
  }
  return state;
}

function isLiteralTree(expression) {
  if (["Literal", "UnitLiteral"].includes(expression.type)) return true;
  if (expression.type === "ArrayExpression") return expression.elements.every(isLiteralTree);
  if (expression.type === "ObjectExpression") return expression.properties.every((p) => isLiteralTree(p.value));
  return false;
}

function literalValue(expression) {
  switch (expression.type) {
    case "Literal": return expression.value;
    case "UnitLiteral": return { value: expression.value, unit: expression.unit };
    case "ArrayExpression": return expression.elements.map(literalValue);
    case "ObjectExpression": return Object.fromEntries(expression.properties.map((p) => [p.key, literalValue(p.value)]));
    default: throw new Error("Non-literal state initializer: " + expression.type);
  }
}
