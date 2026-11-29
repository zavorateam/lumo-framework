export function node(type, fields = {}, token = null) {
  return {
    type,
    ...fields,
    loc: token ? { start: token.start, end: token.end } : null
  };
}

export function sourceSlice(source, start, end) {
  return source.slice(start, end);
}
