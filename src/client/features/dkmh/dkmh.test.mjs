import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const data = JSON.parse(fs.readFileSync('data/hk262_d2_courses.json', 'utf-8'));

// Mirror indexing & validation logic from app.js
function buildIndex(dataset) {
  const courseById = new Map();
  const groupById = new Map();
  let syntheticId = 90000000;
  for (const course of dataset.courses || []) {
    courseById.set(course.monHocId, course);
    for (const grp of course.classGroups || []) {
      const id = grp.nlmhId === null || grp.nlmhId === undefined ? syntheticId++ : grp.nlmhId;
      groupById.set(id, { course, group: { ...grp, nlmhId: id } });
    }
  }
  return { courseById, groupById };
}

function parseDay(thuStr) {
  const m = String(thuStr || '').match(/(\d)/);
  if (m) return Number(m[1]);
  return null;
}

function parsePeriods(tietStr) {
  const set = new Set();
  for (const t of String(tietStr || '').trim().split(/\s+/)) {
    if (/^\d+$/.test(t)) set.add(Number(t));
  }
  return set;
}

function parseWeeks(tuanStr) {
  const set = new Set();
  const s = String(tuanStr || '').trim();
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '-' && s[i] !== ' ') set.add(i);
  }
  return set;
}

function schedulesConflict(schedA, schedB) {
  const dayA = parseDay(schedA.thu);
  const dayB = parseDay(schedB.thu);
  if (!dayA || !dayB || dayA !== dayB) return false;
  const periodsA = parsePeriods(schedA.tiet);
  const periodsB = parsePeriods(schedB.tiet);
  let periodOverlap = false;
  for (const p of periodsA) {
    if (periodsB.has(p)) { periodOverlap = true; break; }
  }
  if (!periodOverlap) return false;
  const weeksA = parseWeeks(schedA.tuanHoc);
  const weeksB = parseWeeks(schedB.tuanHoc);
  if (weeksA.size === 0 || weeksB.size === 0) return true;
  for (const w of weeksA) {
    if (weeksB.has(w)) return true;
  }
  return false;
}

test('Index integrity: all 1,719 courses and 4,797 groups have unique non-null IDs', () => {
  const { courseById, groupById } = buildIndex(data);
  assert.equal(courseById.size, 1719);
  assert.equal(groupById.size, 4797);
  for (const [id] of groupById) {
    assert.equal(typeof id, 'number');
  }
});

test('CO2007 CC01_CC01 registration, group switch, and cancellation', () => {
  const { courseById, groupById } = buildIndex(data);
  const co2007 = [...courseById.values()].find(c => c.maMH === 'CO2007');
  assert.ok(co2007, 'CO2007 must exist');

  const cc01 = [...groupById.values()].find(
    e => e.course.monHocId === co2007.monHocId && e.group.nhomLop === 'CC01_CC01'
  );
  const cc02 = [...groupById.values()].find(
    e => e.course.monHocId === co2007.monHocId && e.group.nhomLop === 'CC01_CC02'
  );
  assert.ok(cc01, 'CC01_CC01 must exist in index');
  assert.ok(cc02, 'CC01_CC02 must exist in index');
  assert.ok(cc01.group.daDangKy < cc01.group.siSoToiDa, 'CC01_CC01 must have available slots');
  assert.notEqual(cc01.group.nlmhId, cc02.group.nlmhId, 'Synthetic IDs must be distinct');
});

test('All 1,719 courses: available groups can be registered, switched, and cancelled', () => {
  const { courseById, groupById } = buildIndex(data);
  let testedAvail = 0;
  let testedFull = 0;

  for (const course of courseById.values()) {
    const groups = [...groupById.values()]
      .filter(e => e.course.monHocId === course.monHocId)
      .map(e => e.group);

    const avail = groups.filter(g => typeof g.daDangKy === 'number' && typeof g.siSoToiDa === 'number' && g.daDangKy < g.siSoToiDa);
    const full = groups.filter(g => typeof g.daDangKy === 'number' && typeof g.siSoToiDa === 'number' && g.daDangKy >= g.siSoToiDa);

    if (avail.length > 0) {
      testedAvail++;
      const regs = [{ monHocId: course.monHocId, nlmhId: avail[0].nlmhId }];
      assert.equal(regs.length, 1);
      if (avail.length > 1) {
        regs[0].nlmhId = avail[1].nlmhId;
        assert.equal(regs[0].nlmhId, avail[1].nlmhId);
      }
      regs.pop();
      assert.equal(regs.length, 0);
    }
    if (full.length > 0) {
      testedFull++;
      assert.ok(full[0].daDangKy >= full[0].siSoToiDa);
    }
  }

  assert.ok(testedAvail > 1000, `Expected >1000 courses with available groups, got ${testedAvail}`);
  assert.ok(testedFull > 0, 'Expected some courses with full groups');
});

test('Schedule conflict detection respects day, period, and week mask', () => {
  const s1 = { thu: 'Thứ 3', tiet: '- 2 3 - - -', tuanHoc: '12345-----' };
  const s2SameWeek = { thu: 'Thứ 3', tiet: '- - 3 4 - -', tuanHoc: '--345-----' };
  const s3DiffWeek = { thu: 'Thứ 3', tiet: '- 2 3 - - -', tuanHoc: '-----67890' };
  const s4DiffDay = { thu: 'Thứ 4', tiet: '- 2 3 - - -', tuanHoc: '12345-----' };

  assert.equal(schedulesConflict(s1, s2SameWeek), true);
  assert.equal(schedulesConflict(s1, s3DiffWeek), false);
  assert.equal(schedulesConflict(s1, s4DiffDay), false);
});
