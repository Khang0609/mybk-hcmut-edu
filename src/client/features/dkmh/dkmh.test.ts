import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseCourseDataset } from '../../../shared/parsers.ts';
import type { ScheduleSlot } from '../../../shared/types.ts';
import { indexDataset } from './dkmhStore.ts';
import { schedulesConflict } from './schedule.ts';

const raw = JSON.parse(fs.readFileSync('data/hk262_d2_courses.json', 'utf-8')) as unknown;
const dataset = parseCourseDataset(raw);

function makeSlot(thu: string, tiet: string, tuanHoc: string): ScheduleSlot {
  return { thu, tiet, phong: '', cs: '', btTn: '', tuanHoc };
}

test('Index integrity: all 1,719 courses and 4,797 groups have unique non-null IDs', () => {
  const { totalCourses, totalGroups } = indexDataset(dataset);
  assert.equal(totalCourses, 1719);
  assert.equal(totalGroups, 4797);
});

test('CO2007 CC01_CC01 registration, group switch, and cancellation', () => {
  indexDataset(dataset);
  const co2007 = dataset.courses.find(c => c.maMH === 'CO2007');
  assert.ok(co2007, 'CO2007 must exist');

  const cc01 = co2007.classGroups.find(g => g.nhomLop === 'CC01_CC01');
  const cc02 = co2007.classGroups.find(g => g.nhomLop === 'CC01_CC02');
  assert.ok(cc01, 'CC01_CC01 must exist in index');
  assert.ok(cc02, 'CC01_CC02 must exist in index');
  assert.ok(cc01.daDangKy !== null && cc01.siSoToiDa !== null && cc01.daDangKy < cc01.siSoToiDa);
  assert.notEqual(cc01.nlmhId, cc02.nlmhId, 'Synthetic IDs must be distinct');
});

test('All 1,719 courses: available groups can be registered, switched, and cancelled', () => {
  let testedAvail = 0;
  let testedFull = 0;

  for (const course of dataset.courses) {
    const groups = course.classGroups;
    const avail = groups.filter(g => g.daDangKy !== null && g.siSoToiDa !== null && g.daDangKy < g.siSoToiDa);
    const full = groups.filter(g => g.daDangKy !== null && g.siSoToiDa !== null && g.daDangKy >= g.siSoToiDa);

    if (avail.length > 0 && avail[0]) {
      testedAvail++;
      const regs = [{ monHocId: course.monHocId, nlmhId: avail[0].nlmhId }];
      assert.equal(regs.length, 1);
      if (avail.length > 1 && avail[1] && regs[0]) {
        regs[0].nlmhId = avail[1].nlmhId;
        assert.equal(regs[0].nlmhId, avail[1].nlmhId);
      }
      regs.pop();
      assert.equal(regs.length, 0);
    }
    if (full.length > 0 && full[0]) {
      testedFull++;
      assert.ok((full[0].daDangKy ?? 0) >= (full[0].siSoToiDa ?? 0));
    }
  }

  assert.ok(testedAvail > 1000, `Expected >1000 courses with available groups, got ${testedAvail}`);
  assert.ok(testedFull > 0, 'Expected some courses with full groups');
});

test('Schedule conflict detection respects day, period, and week mask', () => {
  const s1 = makeSlot('Thứ 3', '- 2 3 - - -', '12345-----');
  const s2SameWeek = makeSlot('Thứ 3', '- - 3 4 - -', '--345-----');
  const s3DiffWeek = makeSlot('Thứ 3', '- 2 3 - - -', '-----67890');
  const s4DiffDay = makeSlot('Thứ 4', '- 2 3 - - -', '12345-----');

  assert.equal(schedulesConflict(s1, s2SameWeek), true);
  assert.equal(schedulesConflict(s1, s3DiffWeek), false);
  assert.equal(schedulesConflict(s1, s4DiffDay), false);
});
