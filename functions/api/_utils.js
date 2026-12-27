
import { json, err, validSymbol, symbolFrom } from './_utils.js';

export async function onRequestGet({ request }) {
  const symbol = symbolFrom(new URL(request.url));

  if (!validSymbol(symbol)) {
    return err('Invalid ticker');
  }

  try {
    const url =
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1d`;

    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0'
      }
    });

    if (!response.ok) {
      return err(
        `Yahoo Chart API returned ${response.status}`,
        502
      );
    }

    const data = await response.json();
    const result = data.chart?.result?.[0];

    if (!result) {
      return err('No market data found for this ticker', 404);
    }

    const meta = result.meta || {};
    const quote = result.indicators?.quote?.[0] || {};
    const closes = quote.close || [];

    const latestClose = [...closes]
      .reverse()
      .find(value => value !== null && Number.isFinite(value));

    const price =
      meta.regularMarketPrice ?? latestClose ?? null;

    if (price === null) {
      return err('Price data unavailable', 404);
    }

    return json({
      symbol: meta.symbol || symbol,
      name: meta.longName || meta.shortName || symbol,
      exchange: meta.fullExchangeName || meta.exchangeName || '',
      price,
      currency: meta.currency || 'USD',
      marketCap: null,
      marketState: 'Yahoo Chart',
      asOf: meta.regularMarketTime
        ? new Date(meta.regularMarketTime * 1000).toISOString()
        : null,
      pe: null,
      ps: null,
      pb: null,
      evEbitda: null,
      source: 'Yahoo Finance Chart API'
    });

  } catch (error) {
    return err(error.message || 'Quote request failed', 502);
  }
}
