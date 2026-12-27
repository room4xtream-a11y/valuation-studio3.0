export function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','access-control-allow-origin':'same-origin'}})}
export function err(message,status=400){return json({error:message},status)}
export function validSymbol(s){return /^[A-Z0-9.^=-]{1,20}$/.test(String(s||'').toUpperCase())}
export async function yahoo(url){const r=await fetch(url,{headers:{'User-Agent':'Mozilla/5.0 ValuationStudio/3.0'}});if(!r.ok)throw new Error('Market data provider returned '+r.status);return r.json()}
export function symbolFrom(url){return (url.searchParams.get('symbol')||'').trim().toUpperCase()}
