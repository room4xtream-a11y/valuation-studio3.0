import { json, err, fmp } from './_utils.js';

export async function onRequestGet({ request, env }) {
  const query = new URL(request.url).searchParams.get('q')?.trim();
  if (!query || query.length < 2) return json({ results: [] });

  try {
    const rows = await fmp(`search-name?query=${encodeURIComponent(query)}&limit=12`, env);
    const results = (Array.isArray(rows) ? rows : [])
      .filter(row => row.symbol)
      .map(row => ({
        symbol: row.symbol,
        shortname: row.name || row.companyName || row.symbol,
        longname: row.name || row.companyName || row.symbol,
        exchange: row.exchangeShortName || row.stockExchange || row.exchange || ''
      }));
    return json({ results, source: 'Financial Modeling Prep' });
  } catch (error) {
    return err(`FMP search failed: ${error.message}`, 502);
  }
}
