/** JSON.parse normally keeps the last duplicate key, losing privilege-injection evidence. */
export function parseStrictJson(source: string): unknown {
  const value: unknown = JSON.parse(source);
  const stack: Array<{ object: boolean; key: boolean; keys: Set<string> }> = [];
  for (let i = 0; i < source.length; i++) {
    const token = source[i];
    if (token === '"') {
      const start = i++;
      for (; i < source.length; i++) {
        if (source[i] === '\\') i++;
        else if (source[i] === '"') break;
      }
      const frame = stack.at(-1);
      if (frame?.object && frame.key) {
        const key: string = JSON.parse(source.slice(start, i + 1));
        if (frame.keys.has(key)) throw new SyntaxError('Claves JSON duplicadas');
        frame.keys.add(key);
        frame.key = false;
      }
    } else if (token === '{' || token === '[') {
      stack.push({ object: token === '{', key: token === '{', keys: new Set() });
    } else if (token === '}' || token === ']') stack.pop();
    else if (token === ',' && stack.at(-1)?.object) stack.at(-1)!.key = true;
  }
  return value;
}
