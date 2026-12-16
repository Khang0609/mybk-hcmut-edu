import { Hono } from 'hono';
import { toStudentId } from '../../shared/parsers.ts';
import type { PortalRepository } from '../repositories/portalRepository.ts';

export function createPortalRoutes(repo: PortalRepository): Hono {
  const routes = new Hono();

  routes.get('/profile/:studentId', c => {
    const studentId = toStudentId(c.req.param('studentId'));
    if (!studentId) return c.json({ ok: false, code: 'ERROR', message: 'Invalid studentId' }, 400);
    const data = repo.getProfile(studentId);
    if (!data) return c.json({ ok: false, code: 'ERROR', message: 'Student not found' }, 404);
    return c.json({ ok: true, code: 'OK', data }, 200);
  });

  routes.patch('/profile/:studentId', async c => {
    const studentId = toStudentId(c.req.param('studentId'));
    if (!studentId) return c.json({ ok: false, code: 'ERROR', message: 'Invalid studentId' }, 400);
    const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body.personalEmail !== 'string' || typeof body.phone !== 'string') {
      return c.json({ ok: false, code: 'ERROR', message: 'Invalid payload' }, 400);
    }
    const updated = repo.updateContact(studentId, body.personalEmail.trim(), body.phone.trim());
    if (!updated) return c.json({ ok: false, code: 'ERROR', message: 'Student not found' }, 404);
    return c.json({ ok: true, code: 'OK', data: updated }, 200);
  });

  routes.get('/schedule/:studentId', c => {
    return c.json({ ok: true, code: 'OK', data: { exams: repo.getExamSchedules() } }, 200);
  });

  routes.get('/grades/:studentId', c => {
    const studentId = toStudentId(c.req.param('studentId'));
    if (!studentId) return c.json({ ok: false, code: 'ERROR', message: 'Invalid studentId' }, 400);
    return c.json({ ok: true, code: 'OK', data: repo.getGradesOverview(studentId) }, 200);
  });

  routes.get('/tuition/:studentId', c => {
    const studentId = toStudentId(c.req.param('studentId'));
    if (!studentId) return c.json({ ok: false, code: 'ERROR', message: 'Invalid studentId' }, 400);
    return c.json({ ok: true, code: 'OK', data: { invoices: repo.getTuitionInvoices(studentId) } }, 200);
  });

  routes.get('/services/:studentId', c => {
    const studentId = toStudentId(c.req.param('studentId'));
    if (!studentId) return c.json({ ok: false, code: 'ERROR', message: 'Invalid studentId' }, 400);
    return c.json({ ok: true, code: 'OK', data: { requests: repo.getServiceRequests(studentId) } }, 200);
  });

  routes.post('/services/:studentId', async c => {
    const studentId = toStudentId(c.req.param('studentId'));
    if (!studentId) return c.json({ ok: false, code: 'ERROR', message: 'Invalid studentId' }, 400);
    const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body.serviceType !== 'string' || typeof body.note !== 'string') {
      return c.json({ ok: false, code: 'ERROR', message: 'Invalid payload' }, 400);
    }
    const created = repo.createServiceRequest(studentId, body.serviceType, String(body.semester ?? '20261'), body.note.trim());
    return c.json({ ok: true, code: 'OK', data: created }, 201);
  });

  routes.delete('/services/:studentId/:requestId', c => {
    const studentId = toStudentId(c.req.param('studentId'));
    const reqId = Number(c.req.param('requestId'));
    if (!studentId || !Number.isInteger(reqId)) {
      return c.json({ ok: false, code: 'ERROR', message: 'Invalid parameters' }, 400);
    }
    const deleted = repo.deleteServiceRequest(studentId, reqId);
    if (!deleted) return c.json({ ok: false, code: 'ERROR', message: 'Not found' }, 404);
    return c.json({ ok: true, code: 'OK', data: { requestId: reqId } }, 200);
  });

  return routes;
}
