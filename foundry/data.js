// Admission boundary for untrusted project and recording files. JSON.parse
// alone discards duplicate members and rounds numbers before validation.
export function parseData(text, limit) {
  if (typeof text !== "string" || text.length > limit || new TextEncoder().encode(text).length > limit)
    throw Error("File exceeds the "+limit+" byte limit");
  const stack = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      const start = i;
      while (++i < text.length && text[i] !== '"') if (text[i] === "\\") i++;
      let next = i+1;
      while (next < text.length && /\s/.test(text[next])) next++;
      if (text[next] === ":" && stack.at(-1)) {
        const key = JSON.parse(text.slice(start,i+1));
        if (stack.at(-1).has(key)) throw Error("Duplicate JSON member");
        stack.at(-1).add(key);
      }
    } else if (c === "[" || c === "{") {
      if (stack.length >= 10) throw Error("Excessive JSON nesting");
      stack.push(c === "{" ? new Set() : null);
    } else if (c === "]" || c === "}") stack.pop();
    else if (/[0-9-]/.test(c)) {
      const start = i;
      while (i+1 < text.length && /[-0-9+.eE]/.test(text[i+1])) i++;
      const token = text.slice(start,i+1);
      if (!Number.isSafeInteger(Number(token)) || String(Number(token)) !== token)
        throw Error("Use exact decimal integer literals");
    }
  }
  return JSON.parse(text);
}

export function fields(value,keys) {
  return !!value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype &&
    Reflect.ownKeys(value).length === keys.length &&
    keys.every(key => Object.hasOwn(value,key) && Object.getOwnPropertyDescriptor(value,key).enumerable &&
      Object.hasOwn(Object.getOwnPropertyDescriptor(value,key),"value"));
}
export function list(value,min,max) {
  return Array.isArray(value) && value.length>=min && value.length<=max &&
    Reflect.ownKeys(value).length===value.length+1 && Array.from({length:value.length},(_,i)=>i)
      .every(i=>Object.hasOwn(value,i) && Object.hasOwn(Object.getOwnPropertyDescriptor(value,i),"value"));
}
export const integer = (x,min,max) => Number.isInteger(x) && x>=min && x<=max && !Object.is(x,-0);
export function freeze(value) {
  if (value && typeof value==="object" && !Object.isFrozen(value)) {
    for (const item of Object.values(value)) freeze(item);
    Object.freeze(value);
  }
  return value;
}
// Only call after admission. Object spelling is incidental, array order is not.
export function canonical(value) {
  return JSON.stringify(value,(_,v) => v && typeof v==="object" && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(key=>[key,v[key]])) : v);
}
export async function digest(value) {
  const bytes = new TextEncoder().encode(canonical(value));
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256",bytes));
  return Array.from(hash,b=>b.toString(16).padStart(2,"0")).join("");
}
