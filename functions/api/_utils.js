export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store'
    }
  });
}

export function err(message, status = 400, details = undefined) {
  return json({ error: message, ...(details ? { details } : {}) }, status);
}

export function validSymbol(symbol) {
  return /^[A-Z0-9.^=-]{1,20}$/.test(String(symbol || '').toUpperCase());
}

export function symbolFrom(url) {
  return (url.searchParams.get('symbol') || '').trim().toUpperCase();
}

export async function fmp(path, env) {
  const key = env?.FMP_API_KEY;
  if (!key) throw new Error('Missing FMP_API_KEY Cloudflare Secret');

  const url = new URL(`https://financialmodelingprep.com/stable/${path}`);
  url.searchParams.set('apikey', key);
  const response = await fetch(url.toString(), {
    headers: { 'accept': 'application/json' }
  });
  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const providerMessage = body?.message || body?.error || body?.['Error Message'];
    throw new Error(`FMP returned ${response.status}${providerMessage ? `: ${providerMessage}` : ''}`);
  }
  if (body && !Array.isArray(body) && (body.error || body['Error Message'] || body.message)) {
    throw new Error(body.error || body['Error Message'] || body.message);
  }
  return body;
}
