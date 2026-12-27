import { json, err, validSymbol, symbolFrom, fmp } from './_utils.js';

export async function onRequestGet({ request, env }) {
  const symbol = symbolFrom(new URL(request.url));
  if (!validSymbol(symbol)) return err('Invalid ticker');

  try {
    const [quoteResult, profileResult] = await Promise.allSettled([
      fmp(`quote?symbol=${encodeURIComponent(symbol)}`, env),
      fmp(`profile?symbol=${encodeURIComponent(symbol)}`, env)
    ]);
    const quote = quoteResult.status === 'fulfilled' && Array.isArray(quoteResult.value)
      ? quoteResult.value[0] : null;
    const profile = profileResult.status === 'fulfilled' && Array.isArray(profileResult.value)
      ? profileResult.value[0] : null;

    if (!quote && !profile) {
      const reason = quoteResult.status === 'rejected' ? quoteResult.reason?.message :
        profileResult.status === 'rejected' ? profileResult.reason?.message : 'No quote/profile data returned';
      return err(`FMP quote unavailable: ${reason}`, 502);
    }

    return json({
      symbol,
      name: profile?.companyName || quote?.name || symbol,
      exchange: profile?.exchangeShortName || quote?.exchange || quote?.exchangeShortName || '',
      price: quote?.price ?? profile?.price ?? null,
      currency: profile?.currency || quote?.currency || 'USD',
      marketCap: quote?.marketCap ?? profile?.mktCap ?? null,
      marketState: 'FMP latest quote',
      asOf: quote?.timestamp ? new Date(Number(quote.timestamp) * 1000).toISOString() : (quote?.time || profile?.ipoDate || null),
      pe: quote?.pe ?? null,
      ps: null,
      pb: null,
      evEbitda: null,
      source: 'Financial Modeling Prep quote/profile'
    });
  } catch (error) {
    return err(`FMP quote failed: ${error.message}`, 502);
  }
}
