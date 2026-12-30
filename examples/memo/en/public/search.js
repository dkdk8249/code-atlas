// Keeps only notes that contain every word, and moves title matches up
export function search(notes, words) {
  const keys = words.toLowerCase().split(/\s+/).filter(Boolean);
  const newest = (a, b) => b.updated - a.updated;
  if (!keys.length) return [...notes].sort(newest);

  const inTitle = note => keys.filter(k => note.title.toLowerCase().includes(k)).length;
  return notes
    .filter(note => { const text = note.text().toLowerCase(); return keys.every(k => text.includes(k)); })
    .sort((a, b) => inTitle(b) - inTitle(a) || newest(a, b));
}
