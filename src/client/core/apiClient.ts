import { parseCourseDataset } from '../../shared/parsers.ts';
import type { CourseDataset } from '../../shared/types.ts';

/**
 * Fetch course snapshot JSON and parse at the boundary.
 */
export async function fetchCourseDataset(url = 'data/hk262_d2_courses.json'): Promise<CourseDataset> {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const raw = (await resp.json()) as unknown;
  return parseCourseDataset(raw);
}
