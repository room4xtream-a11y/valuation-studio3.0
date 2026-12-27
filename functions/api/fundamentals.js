import { json, err, validSymbol, symbolFrom, fmp } from './_utils.js';

export async function onRequestGet({ request, env }) {
  const symbol = symbolFrom(new URL(request.url));
  if (!validSymbol(symbol)) return err('Invalid ticker');

  const endpoint = name => fmp(`${name}?symbol=${encodeURIComponent(symbol)}&limit=1`, env);
  const [incomeResult, cashflowResult, balanceResult] = await Promise.allSettled([
    endpoint('income-statement'),
    endpoint('cash-flow-statement'),
    endpoint('balance-sheet-statement')
  ]);

  const income = incomeResult.status === 'fulfilled' && Array.isArray(incomeResult.value)
    ? incomeResult.value[0] : null;
  const cashflow = cashflowResult.status === 'fulfilled' && Array.isArray(cashflowResult.value)
    ? cashflowResult.value[0] : null;
  const balance = balanceResult.status === 'fulfilled' && Array.isArray(balanceResult.value)
    ? balanceResult.value[0] : null;

  if (!income && !cashflow && !balance) {
    const errors = [incomeResult, cashflowResult, balanceResult]
      .filter(result => result.status === 'rejected')
      .map(result => result.reason?.message || 'Unknown FMP error');
    return err(`FMP fundamentals unavailable: ${errors.join(' | ') || 'No statement data returned'}`, 502);
  }

  const revenue = income?.revenue ?? null;
  const netIncome = income?.netIncome ?? null;
  const freeCashFlow = cashflow?.freeCashFlow ??
    (cashflow?.operatingCashFlow != null && cashflow?.capitalExpenditure != null
      ? cashflow.operatingCashFlow + cashflow.capitalExpenditure : null);
  const shares = income?.weightedAverageShsOutDil ?? income?.weightedAverageShsOut ?? null;
  const totalDebt = balance?.totalDebt ??
    ((balance?.shortTermDebt ?? 0) + (balance?.longTermDebt ?? 0));
  const totalCash = balance?.cashAndCashEquivalents ?? balance?.cashAndShortTermInvestments ?? null;

  return json({
    revenue,
    freeCashFlow,
    netIncome,
    totalDebt: balance ? totalDebt : null,
    totalCash,
    shares,
    fcfPerShare: freeCashFlow != null && Number(shares) > 0 ? freeCashFlow / shares : null,
    asOf: income?.date || cashflow?.date || balance?.date || null,
    source: 'Financial Modeling Prep financial statements (latest annual filing; coverage may vary)',
    coverage: {
      incomeStatement: Boolean(income),
      cashFlowStatement: Boolean(cashflow),
      balanceSheet: Boolean(balance)
    }
  });
}
