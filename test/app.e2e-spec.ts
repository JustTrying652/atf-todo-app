import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { pool } from '../src/db';
import { runMigrations } from '../src/db/migrate';

type Body = Record<string, any>;

describe('To-do API (e2e)', () => {
  let app: INestApplication<App>;
  const run = Date.now().toString(36);
  const emailA = `alice-${run}@example.com`;
  const emailB = `bob-${run}@example.com`;
  const password = 'correct-horse-1';

  let tokenA: string;
  let tokenB: string;
  let agentA: ReturnType<typeof request.agent>;

  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    await runMigrations();
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
    agentA = request.agent(app.getHttpServer());
  });

  afterAll(async () => {
  if (app) {
    await app.close();
  }

  await pool.end();
});

  describe('auth', () => {
    it('blocks signed-out requests', async () => {
      await http().get('/api/lists').expect(401);
      await http().get('/api/auth/me').expect(401);
      await http().get('/api/admin/users').expect(401);
    });

    it('rejects empty sign-up fields with clear messages', async () => {
      const res = await http().post('/api/auth/register').send({}).expect(400);
      const messages = (res.body as Body).message as string[];
      expect(messages).toEqual(
        expect.arrayContaining(['Email is required', 'Password is required']),
      );
    });

    it('signs up and logs straight in', async () => {
      const res = await agentA
        .post('/api/auth/register')
        .send({ email: emailA, password })
        .expect(201);
      const body = res.body as Body;
      expect(body.accessToken).toEqual(expect.any(String));
      expect(body.user).toMatchObject({ email: emailA });
      expect(body.user).not.toHaveProperty('passwordHash');
      expect(res.headers['set-cookie'][0]).toMatch(/refresh_token=.*HttpOnly/);
      tokenA = body.accessToken as string;

      const b = await http()
        .post('/api/auth/register')
        .send({ email: emailB, password })
        .expect(201);
      tokenB = (b.body as Body).accessToken as string;
    });

    it('rejects a duplicate account, ignoring email case', async () => {
      const res = await http()
        .post('/api/auth/register')
        .send({ email: emailA.toUpperCase(), password })
        .expect(409);
      expect((res.body as Body).message).toBe(
        'An account with this email already exists',
      );
    });

    it('rejects wrong credentials', async () => {
      const res = await http()
        .post('/api/auth/login')
        .send({ email: emailA, password: 'wrong-password' })
        .expect(401);
      expect((res.body as Body).message).toBe('Incorrect email or password');
      await http()
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password })
        .expect(401);
    });

    it('restores the session from the cookie (page refresh)', async () => {
      const res = await agentA.post('/api/auth/refresh').expect(200);
      expect((res.body as Body).user).toMatchObject({ email: emailA });
      await http()
        .get('/api/auth/me')
        .set(auth((res.body as Body).accessToken as string))
        .expect(200);
    });

    it('keeps the first device signed in when a second one logs in', async () => {
      const phone = request.agent(app.getHttpServer());
      await phone
        .post('/api/auth/login')
        .send({ email: emailA, password })
        .expect(200);
      await phone.post('/api/auth/refresh').expect(200);
      await agentA.post('/api/auth/refresh').expect(200);
    });

    it('does not let a normal user into admin routes', async () => {
      await http().get('/api/admin/users').set(auth(tokenA)).expect(403);
    });
  });

  describe('lists and items', () => {
    let listId: string;
    let itemIds: string[] = [];

    it('creates, lists and renames a list', async () => {
      await http()
        .post('/api/lists')
        .set(auth(tokenA))
        .send({ name: '   ' })
        .expect(400);

      const created = await http()
        .post('/api/lists')
        .set(auth(tokenA))
        .send({ name: '  Groceries ' })
        .expect(201);
      listId = (created.body as Body).id as string;
      expect(created.body).toMatchObject({ name: 'Groceries', openCount: 0 });

      await http()
        .patch(`/api/lists/${listId}`)
        .set(auth(tokenA))
        .send({ name: 'Food' })
        .expect(200);
    });

    it('adds, edits, completes and re-opens items, with open counts', async () => {
      for (const text of ['Milk', 'Eggs', 'Bread']) {
        const res = await http()
          .post(`/api/lists/${listId}/items`)
          .set(auth(tokenA))
          .send({ text })
          .expect(201);
        itemIds.push((res.body as Body).id as string);
      }

      await http()
        .patch(`/api/items/${itemIds[0]}`)
        .set(auth(tokenA))
        .send({ done: true })
        .expect(200);
      await http()
        .patch(`/api/items/${itemIds[1]}`)
        .set(auth(tokenA))
        .send({ text: 'Free-range eggs' })
        .expect(200);

      const lists = await http()
        .get('/api/lists')
        .set(auth(tokenA))
        .expect(200);
      expect(lists.body).toEqual([
        expect.objectContaining({
          id: listId,
          name: 'Food',
          openCount: 2,
          totalCount: 3,
        }),
      ]);

      const detail = await http()
        .get(`/api/lists/${listId}`)
        .set(auth(tokenA))
        .expect(200);
      const body = detail.body as Body;
      expect(body.openCount).toBe(2);
      expect(body.items).toEqual([
        expect.objectContaining({ text: 'Milk', done: true }),
        expect.objectContaining({ text: 'Free-range eggs', done: false }),
        expect.objectContaining({ text: 'Bread', done: false }),
      ]);

      const reopened = await http()
        .patch(`/api/items/${itemIds[0]}`)
        .set(auth(tokenA))
        .send({ done: false })
        .expect(200);
      expect((reopened.body as Body).done).toBe(false);
    });

    it('rejects fields the client may not set', async () => {
      await http()
        .patch(`/api/items/${itemIds[0]}`)
        .set(auth(tokenA))
        .send({ listId: '00000000-0000-0000-0000-000000000000' })
        .expect(400);
      await http()
        .post('/api/lists')
        .set(auth(tokenA))
        .send({ name: 'x', userId: '00000000-0000-0000-0000-000000000000' })
        .expect(400);
      await http()
        .patch(`/api/items/${itemIds[0]}`)
        .set(auth(tokenA))
        .send({ done: 'yes' })
        .expect(400);
    });

    it("never lets one user read or change another user's data", async () => {
      const bLists = await http()
        .get('/api/lists')
        .set(auth(tokenB))
        .expect(200);
      expect(bLists.body).toEqual([]);

      await http().get(`/api/lists/${listId}`).set(auth(tokenB)).expect(404);
      await http()
        .patch(`/api/lists/${listId}`)
        .set(auth(tokenB))
        .send({ name: 'pwned' })
        .expect(404);
      await http()
        .post(`/api/lists/${listId}/items`)
        .set(auth(tokenB))
        .send({ text: 'pwned' })
        .expect(404);
      await http()
        .patch(`/api/items/${itemIds[0]}`)
        .set(auth(tokenB))
        .send({ done: true })
        .expect(404);
      await http()
        .delete(`/api/items/${itemIds[0]}`)
        .set(auth(tokenB))
        .expect(404);
      await http().delete(`/api/lists/${listId}`).set(auth(tokenB)).expect(404);

      // Still intact for the owner.
      const detail = await http()
        .get(`/api/lists/${listId}`)
        .set(auth(tokenA))
        .expect(200);
      expect((detail.body as Body).name).toBe('Food');
      expect((detail.body as Body).items).toHaveLength(3);
    });

    it('returns 400, not 500, for malformed ids', async () => {
      await http().get('/api/lists/not-a-uuid').set(auth(tokenA)).expect(400);
    });

    it('deletes an item, then the list with its items', async () => {
      await http()
        .delete(`/api/items/${itemIds[2]}`)
        .set(auth(tokenA))
        .expect(200);
      await http().delete(`/api/lists/${listId}`).set(auth(tokenA)).expect(200);
      await http().get(`/api/lists/${listId}`).set(auth(tokenA)).expect(404);
      await http()
        .patch(`/api/items/${itemIds[0]}`)
        .set(auth(tokenA))
        .send({ done: true })
        .expect(404);
      itemIds = [];
    });
  });

  it('logs out and the session can no longer be restored', async () => {
    await agentA.post('/api/auth/logout').expect(200);
    await agentA.post('/api/auth/refresh').expect(401);
  });
});
