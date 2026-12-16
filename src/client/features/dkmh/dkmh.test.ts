import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseCourseDataset } from '../../../shared/parsers.ts';
import { schedulesConflict } from '../../../shared/schedule.ts';
import type { ScheduleSlot } from '../../../shared/types.ts';

const raw = JSON.parse(fs.readFileSync('data/hk262_d2_courses.json', 'utf-8')) as unknown;
const dataset = parseCourseDataset(raw);

function makeSlot(thu: string, tiet: string, tuanHoc: string): ScheduleSlot {
  return { thu, tiet, phong: '', cs: '', btTn: '', tuanHoc };
}

test('Dataset parser: all 1,719 courses and 4,797 groups have unique non-null IDs', () => {
  const courseIds = new Set<number>();
  const groupIds = new Set<number>();
  for (const c of dataset.courses) {
    courseIds.add(c.monHocId);
    for (const g of c.classGroups) {
      groupIds.add(g.nlmhId);
    }
  }
  assert.equal(courseIds.size, 1719);
  assert.equal(groupIds.size, 4797);
});

test('CO2007 CC01_CC01 and CC01_CC02 have distinct synthetic IDs', () => {
  const co2007 = dataset.courses.find(c => c.maMH === 'CO2007');
  assert.ok(co2007, 'CO2007 must exist');

  const cc01 = co2007.classGroups.find(g => g.nhomLop === 'CC01_CC01');
  const cc02 = co2007.classGroups.find(g => g.nhomLop === 'CC01_CC02');
  assert.ok(cc01 && cc02);
  assert.ok(cc01.daDangKy !== null && cc01.siSoToiDa !== null && cc01.daDangKy < cc01.siSoToiDa);
  assert.notEqual(cc01.nlmhId, cc02.nlmhId);
});

test('Schedule conflict detection respects day, period bitmask, and week bitmask', () => {
  const s1 = makeSlot('Thứ 3', '- 2 3 - - -', '12345-----');
  const s2SameWeek = makeSlot('Thứ 3', '- - 3 4 - -', '--345-----');
  const s3DiffWeek = makeSlot('Thứ 3', '- 2 3 - - -', '-----67890');
  const s4DiffDay = makeSlot('Thứ 4', '- 2 3 - - -', '12345-----');

  assert.equal(schedulesConflict(s1, s2SameWeek), true);
  assert.equal(schedulesConflict(s1, s3DiffWeek), false);
  assert.equal(schedulesConflict(s1, s4DiffDay), false);
});
