import { demoRequest } from './demo';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://syntron.com.br/sistemas/apis';
const TIMEOUT_MS = 20000;

export const isDemo = process.env.EXPO_PUBLIC_DEMO_MODE === 'true';

/** `fromServer` tells a refusal by the server from a connection failure. */
export class ApiError extends Error {
  constructor(message, { fromServer = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.fromServer = fromServer;
  }
}

function refusal(data, fallback) {
  const message = [data?.message, data?.error].find((value) => typeof value === 'string' && value);
  return new ApiError(message || fallback, { fromServer: true });
}

async function request(path, { query, ...options } = {}) {
  if (isDemo) return demoRequest(path, { query, ...options });

  const search = query ? `?${new URLSearchParams(query).toString()}` : '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response;
  let text;
  try {
    response = await fetch(`${BASE_URL}/${path}${search}`, { ...options, signal: controller.signal });
    text = await response.text();
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor. Verifique a internet e tente de novo.');
  } finally {
    clearTimeout(timer);
  }

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ApiError('O servidor respondeu em um formato inesperado. Tente de novo mais tarde.');
  }
  if (!response.ok) throw refusal(data, `O servidor recusou o pedido (${response.status}).`);
  return data;
}

const isRefused = (data) => Boolean(data?.error) || data?.success === false || data?.status === 'error';

/** Raw answer, for endpoints with their own format, such as the login. */
export const get = (path, query) => request(path, { query });

/** The endpoints answer with a plain list, `{ status, data }` or `{ error, data }`. */
export async function getList(path, query, { key = 'data', emptyWhenRefused = false } = {}) {
  try {
    const data = await get(path, query);
    if (Array.isArray(data)) return data;
    if (isRefused(data)) throw refusal(data, 'Não foi possível carregar os dados.');
    return Array.isArray(data?.[key]) ? data[key] : [];
  } catch (error) {
    if (emptyWhenRefused && error.fromServer) return [];
    throw error;
  }
}

/** Sends data and fails unless the server confirms it. */
export async function send(path, body, { query, confirmed = true, method = 'POST' } = {}) {
  const isForm = body instanceof FormData || body instanceof URLSearchParams;
  const headers = { Accept: 'application/json' };
  if (body instanceof URLSearchParams) headers['Content-Type'] = 'application/x-www-form-urlencoded';
  else if (body && !isForm) headers['Content-Type'] = 'application/json';

  let payload = body;
  if (body instanceof URLSearchParams) payload = body.toString();
  else if (body && !isForm) payload = JSON.stringify(body);

  const data = await request(path, { query, method, headers, body: payload });
  const accepted = confirmed ? Boolean(data?.success) || data?.status === 'success' : true;
  if (isRefused(data) || !accepted) throw refusal(data, 'O servidor não confirmou a operação.');
  return data;
}

export const login = (user, password) =>
  request('cad_usuario.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usu_login: user, usu_senha: password }),
  });
