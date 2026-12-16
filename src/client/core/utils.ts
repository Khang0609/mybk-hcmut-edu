import { normalizeSearchText } from '../../shared/parsers.ts';

export function normalizeText(str: unknown): string {
  return normalizeSearchText(str);
}

export function formatDateVi(iso: string): string {
  const m = iso.slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso.slice(0, 10);
}
