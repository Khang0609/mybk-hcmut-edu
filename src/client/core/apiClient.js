/**
 * Fetch course snapshot JSON. Kept separate from DOM/render so swapping to live API or React is trivial.
 */
export async function fetchCourseDataset(url = 'data/hk262_d2_courses.json') {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return resp.json();
}
