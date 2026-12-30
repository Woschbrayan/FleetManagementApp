import { expect, it, vi } from 'vitest';

import { getList, login, send } from '../src/api/client';

function answer(body, status = 200) {
  const fetch = vi.fn(async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

it('reads every list format of the server', async () => {
  answer([1]);
  expect(await getList('a.php')).toEqual([1]);
  answer({ status: 'success', data: [2] });
  expect(await getList('a.php')).toEqual([2]);
  answer({ error: false, data: [3] });
  expect(await getList('a.php')).toEqual([3]);
  answer({ status: 'success', fotos: [4] });
  expect(await getList('a.php', {}, { key: 'fotos' })).toEqual([4]);
});

it('tells a refusal from a connection failure', async () => {
  answer({ error: true, message: 'Nada encontrado' });
  await expect(getList('a.php')).rejects.toThrow('Nada encontrado');
  expect(await getList('a.php', {}, { emptyWhenRefused: true })).toEqual([]);

  vi.stubGlobal('fetch', async () => {
    throw new TypeError('offline');
  });
  await expect(getList('a.php', {}, { emptyWhenRefused: true })).rejects.toThrow('conectar');
});

it('requires a confirmation when sending', async () => {
  const fetch = answer({ success: true });
  await send('a.php', { id: 1 }, { query: { acao: 'x' } });
  const [url, options] = fetch.mock.calls[0];
  expect(url).toMatch(/\/a\.php\?acao=x$/);
  expect(options).toMatchObject({ method: 'POST', body: '{"id":1}', headers: { 'Content-Type': 'application/json' } });

  answer({});
  await expect(send('a.php', {})).rejects.toThrow('não confirmou');
  await expect(send('a.php', {}, { confirmed: false })).resolves.toEqual({});
  answer({ error: 'Já encerrado' });
  await expect(send('a.php', {}, { confirmed: false })).rejects.toThrow('Já encerrado');
});

it('lets the platform set the form boundary', async () => {
  const fetch = answer({ success: true });
  await send('a.php', new FormData());
  expect(fetch.mock.calls[0][1].headers).not.toHaveProperty('Content-Type');
});

it('explains broken answers', async () => {
  answer('<html>Fatal error</html>');
  await expect(getList('a.php')).rejects.toThrow('formato inesperado');
  answer({ message: 'Senha incorreta' }, 401);
  await expect(login('a', 'b')).rejects.toThrow('Senha incorreta');
});
