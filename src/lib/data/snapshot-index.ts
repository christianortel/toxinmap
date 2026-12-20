export function hashIndex(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i++)
    hash = (hash * 31 + value.charCodeAt(i)) & 255;
  return hash;
}
export const keyPart = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 2);
export function searchKeys(title: string, place: string, highlights: string[]) {
  const keys = new Set<number>();
  for (const text of [title, place, ...highlights]) {
    const prefix = keyPart(text);
    if (prefix) keys.add(hashIndex(prefix));
  }
  return keys;
}
