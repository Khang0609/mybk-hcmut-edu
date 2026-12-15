import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.env.PORT || 8081);
const ROOT = process.cwd();

// Preload static assets into memory (zero disk I/O per request)
const staticFiles = new Map([
  ['/', { body: fs.readFileSync(path.join(ROOT, 'index.html')), type: 'text/html; charset=utf-8' }],
  ['/index.html', { body: fs.readFileSync(path.join(ROOT, 'index.html')), type: 'text/html; charset=utf-8' }],
  ['/styles.css', { body: fs.readFileSync(path.join(ROOT, 'styles.css')), type: 'text/css; charset=utf-8' }],
  ['/app.js', { body: fs.readFileSync(path.join(ROOT, 'app.js')), type: 'application/javascript; charset=utf-8' }],
  ['/hk262_d2_courses.json', { body: fs.readFileSync(path.join(ROOT, 'hk262_d2_courses.json')), type: 'application/json; charset=utf-8' }]
]);

// Build atomic in-memory seat & course state
const dataset = JSON.parse(staticFiles.get('/hk262_d2_courses.json').body.toString('utf-8'));
const groups = new Map(); // nlmhId -> { monHocId, maMH, nhomLop, registered, max }
const studentRegs = new Map(); // studentId -> Map<monHocId, nlmhId>

let syntheticId = 90000000;
for (const course of dataset.courses || []) {
  for (const grp of course.classGroups || []) {
    const id = grp.nlmhId === null || grp.nlmhId === undefined ? syntheticId++ : grp.nlmhId;
    groups.set(id, {
      monHocId: course.monHocId,
      maMH: course.maMH,
      nhomLop: grp.nhomLop,
      registered: typeof grp.daDangKy === 'number' ? grp.daDangKy : 0,
      max: typeof grp.siSoToiDa === 'number' ? grp.siSoToiDa : 80
    });
  }
}

const metrics = { totalRequests: 0, registerOk: 0, registerFull: 0, registerDup: 0, dropOk: 0 };

function sendJson(res, status, obj) {
  const buf = Buffer.from(JSON.stringify(obj));
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': buf.length
  });
  res.end(buf);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf-8') || '{}'));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

export function createServer() {
  return http.createServer(async (req, res) => {
    metrics.totalRequests++;
    const urlPath = (req.url || '/').split('?')[0];

    if (req.method === 'GET') {
      if (urlPath === '/api/stats') {
        return sendJson(res, 200, metrics);
      }
      const asset = staticFiles.get(urlPath);
      if (asset) {
        res.writeHead(200, {
          'Content-Type': asset.type,
          'Content-Length': asset.body.length,
          'Cache-Control': 'public, max-age=300'
        });
        return res.end(asset.body);
      }
      return sendJson(res, 404, { code: 'ERROR', msg: 'Not found' });
    }

    if (req.method === 'POST' && urlPath === '/api/register') {
      try {
        const { studentId, nlmhId } = await readJsonBody(req);
        const grp = groups.get(Number(nlmhId));
        if (!grp) return sendJson(res, 404, { code: 'ERROR', msg: 'Group not found' });

        let stuMap = studentRegs.get(studentId);
        if (!stuMap) {
          stuMap = new Map();
          studentRegs.set(studentId, stuMap);
        }
        if (stuMap.has(grp.monHocId)) {
          metrics.registerDup++;
          return sendJson(res, 409, { code: 'ERROR', msg: 'Duplicate course' });
        }
        if (grp.registered >= grp.max) {
          metrics.registerFull++;
          return sendJson(res, 409, { code: 'ERROR', msg: 'Class full' });
        }

        grp.registered++;
        stuMap.set(grp.monHocId, Number(nlmhId));
        metrics.registerOk++;
        return sendJson(res, 200, { code: 'SUCCESS', registered: grp.registered, max: grp.max });
      } catch {
        return sendJson(res, 400, { code: 'ERROR', msg: 'Invalid JSON' });
      }
    }

    if (req.method === 'POST' && urlPath === '/api/drop') {
      try {
        const { studentId, nlmhId } = await readJsonBody(req);
        const grp = groups.get(Number(nlmhId));
        const stuMap = studentRegs.get(studentId);
        if (!grp || !stuMap || stuMap.get(grp.monHocId) !== Number(nlmhId)) {
          return sendJson(res, 404, { code: 'ERROR', msg: 'Registration not found' });
        }
        stuMap.delete(grp.monHocId);
        grp.registered = Math.max(0, grp.registered - 1);
        metrics.dropOk++;
        return sendJson(res, 200, { code: 'SUCCESS', registered: grp.registered, max: grp.max });
      } catch {
        return sendJson(res, 400, { code: 'ERROR', msg: 'Invalid JSON' });
      }
    }

    return sendJson(res, 405, { code: 'ERROR', msg: 'Method not allowed' });
  });
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const srv = createServer();
  srv.listen(PORT, '127.0.0.1', () => {
    console.log(`DKMH backend listening on http://127.0.0.1:${PORT}`);
  });
}
