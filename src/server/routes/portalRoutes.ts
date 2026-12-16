import { Hono } from 'hono';
import {
  parseContactPayload,
  parseServiceRequestPayload,
  toStudentId
} from '../../shared/parsers.ts';
import type { PortalRepository } from '../repositories/portalRepository.ts';

function registerPortalReadRoutes(routes: Hono, repo: PortalRepository): void {
  routes.get('/profile/:studentId', c => {
    const studentId = toStudentId(c.req.param('studentId'));
    if (!studentId) return c.json({ ok: false, code: 'ERROR', message: 'Invalid studentId' }, 400);
    const data = repo.getProfile(studentId);
    if (!data) return c.json({ ok: false, code: 'ERROR', message: 'Student not found' }, 404);
    return c.json({ ok: true, code: 'OK', data }, 200);
  });

  routes.get('/schedule/:studentId', c => {
    const studentId = toStudentId(c.req.param('studentId'));
    if (!studentId) return c.json({ ok: false, code: 'ERROR', message: 'Invalid studentId' }, 400);
    return c.json({ ok: true, code: 'OK', data: { exams: repo.getExamSchedules(studentId) } }, 200);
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
}

function registerPortalWriteRoutes(routes: Hono, repo: PortalRepository): void {
  routes.patch('/profile/:studentId', async c => {
    const studentId = toStudentId(c.req.param('studentId'));
    if (!studentId) return c.json({ ok: false, code: 'ERROR', message: 'Invalid studentId' }, 400);
    const raw = (await c.req.json().catch(() => null)) as unknown;
    const payload = parseContactPayload(raw);
    if (!payload) {
      return c.json({ ok: false, code: 'ERROR', message: 'Email hoặc số điện thoại không hợp lệ' }, 400);
    }
    const updated = repo.updateContact(studentId, payload.personalEmail, payload.phone);
    if (!updated) return c.json({ ok: false, code: 'ERROR', message: 'Student not found' }, 404);
    return c.json({ ok: true, code: 'OK', data: updated }, 200);
  });

  routes.post('/services/:studentId', async c => {
    const studentId = toStudentId(c.req.param('studentId'));
    if (!studentId) return c.json({ ok: false, code: 'ERROR', message: 'Invalid studentId' }, 400);
    const raw = (await c.req.json().catch(() => null)) as unknown;
    const payload = parseServiceRequestPayload(raw);
    if (!payload) {
      return c.json({ ok: false, code: 'ERROR', message: 'Dữ liệu yêu cầu dịch vụ không hợp lệ' }, 400);
    }
    const created = repo.createServiceRequest(studentId, payload.serviceType, payload.semester, payload.note);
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
}

export function createPortalRoutes(repo: PortalRepository): Hono {
  const routes = new Hono();
  registerPortalReadRoutes(routes, repo);
  registerPortalWriteRoutes(routes, repo);
  return routes;
}
