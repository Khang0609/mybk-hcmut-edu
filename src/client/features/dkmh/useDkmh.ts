import { useEffect, useSyncExternalStore } from 'react';
import type { StudentId } from '../../../shared/types.ts';
import {
  getDkmhSnapshot,
  loadDkmhCatalog,
  loadDkmhState,
  subscribeDkmh,
  type CatalogQuery,
  type DkmhSnapshot
} from './dkmhStore.ts';

export function useDkmhSnapshot(studentId?: StudentId): DkmhSnapshot {
  const snap = useSyncExternalStore(subscribeDkmh, getDkmhSnapshot, getDkmhSnapshot);

  useEffect(() => {
    if (studentId) void loadDkmhState(studentId);
  }, [studentId]);

  return snap;
}

export function useDkmhCatalog(query: CatalogQuery): void {
  useEffect(() => {
    void loadDkmhCatalog(query);
  }, [query.q, query.availOnly, query.page]);
}
