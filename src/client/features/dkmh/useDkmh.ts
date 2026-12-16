import { useSyncExternalStore } from 'react';
import { getDkmhSnapshot, subscribeDkmh, type DkmhSnapshot } from './dkmhStore.ts';

export function useDkmhSnapshot(): DkmhSnapshot {
  return useSyncExternalStore(subscribeDkmh, getDkmhSnapshot, getDkmhSnapshot);
}
