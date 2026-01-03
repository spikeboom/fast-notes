import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

const DEFAULT_DAYS = 30;

function formatUsd(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  if (Math.abs(value) > 0 && Math.abs(value) < 0.1) {
    return `$${value.toFixed(4)}`;
  }
  return `$${value.toFixed(2)}`;
}

function sumOpenAICostsFromPayload(payload) {
  const buckets = Array.isArray(payload?.data) ? payload.data : [];
  let total = 0;
  for (const bucket of buckets) {
    const results = Array.isArray(bucket?.results) ? bucket.results : [];
    for (const result of results) {
      const raw = result?.amount?.value;
      if (typeof raw === 'number') {
        total += raw;
      } else if (typeof raw === 'string') {
        const parsed = Number(raw);
        if (!Number.isNaN(parsed)) total += parsed;
      }
    }
  }
  return total;
}

function UsageBlock({ title, subtitle, data, totalLabel, totalValue, error, extraMetrics }) {
  return (
    <section className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-zinc-900">{title}</h3>
          <p className="text-sm text-zinc-500">{subtitle}</p>
        </div>
        {error ? (
          <div className="flex items-center gap-2 text-rose-500 text-sm">
            <AlertTriangle size={18} />
            <span>{error}</span>
          </div>
        ) : null}
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-4">
          <div className="rounded-xl border border-zinc-100 bg-zinc-50 p-4">
            <p className="text-xs uppercase tracking-wide text-zinc-500">{totalLabel}</p>
            <p className="mt-2 text-2xl font-semibold text-zinc-900">{totalValue}</p>
          </div>
          {extraMetrics && extraMetrics.length > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {extraMetrics.map((metric, idx) => (
                <div key={idx} className="rounded-xl border border-zinc-100 bg-white p-3">
                  <p className="text-xs uppercase tracking-wide text-zinc-500">{metric.label}</p>
                  <p className="mt-1 text-lg font-semibold text-zinc-900">{metric.value}</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <div className="rounded-xl border border-zinc-100 bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-zinc-500">Dados brutos</p>
          <pre className="mt-2 max-h-48 overflow-auto text-xs text-zinc-600 whitespace-pre-wrap">
            {data ? JSON.stringify(data, null, 2) : 'Sem dados.'}
          </pre>
        </div>
      </div>
    </section>
  );
}

function UsageView() {
  const [days, setDays] = useState(DEFAULT_DAYS);
  const [state, setState] = useState({
    openaiStatus: 'idle',
    xaiStatus: 'idle',
    data: null
  });

  const openaiTotal = useMemo(() => {
    const total = state?.data?.openai?.totalCostUsd;
    const costsPayload = state?.data?.openai?.costs;
    const recomputed = sumOpenAICostsFromPayload(costsPayload);
    if (typeof total === 'number' && total > 0) return total;
    if (recomputed > 0) return recomputed;
    if (typeof total === 'number') return total;
    return null;
  }, [state]);

  const xaiBalance = useMemo(() => {
    // Primeiro tenta pegar o totalCreditsUsd que já vem calculado
    const total = state?.data?.xai?.totalCreditsUsd;
    if (typeof total === 'number') return total;

    // Fallback para estrutura antiga (se houver)
    const prepaid = state?.data?.xai?.prepaid;
    const balance = prepaid?.balance?.value ?? prepaid?.balance ?? prepaid?.value;
    return typeof balance === 'number' ? balance : null;
  }, [state]);

  const xaiSpent = useMemo(() => {
    const spent = state?.data?.xai?.totalSpentUsd;
    return typeof spent === 'number' ? spent : null;
  }, [state]);

  const xaiPurchased = useMemo(() => {
    const purchased = state?.data?.xai?.totalPurchasedUsd;
    return typeof purchased === 'number' ? purchased : null;
  }, [state]);

  const refreshOpenAI = async () => {
    setState((prev) => ({ ...prev, openaiStatus: 'loading' }));
    try {
      const data = await window.api.getUsageSummary({ days, provider: 'openai' });
      setState((prev) => ({
        ...prev,
        openaiStatus: 'ready',
        data: { ...prev.data, openai: data.openai }
      }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        openaiStatus: 'error',
        data: { ...prev.data, openai: { configured: false, error: error.message } }
      }));
    }
  };

  const refreshXai = async () => {
    setState((prev) => ({ ...prev, xaiStatus: 'loading' }));
    try {
      const data = await window.api.getUsageSummary({ days, provider: 'xai' });
      setState((prev) => ({
        ...prev,
        xaiStatus: 'ready',
        data: { ...prev.data, xai: data.xai }
      }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        xaiStatus: 'error',
        data: { ...prev.data, xai: { configured: false, error: error.message } }
      }));
    }
  };

  useEffect(() => {
    refreshOpenAI();
    refreshXai();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex-1 overflow-auto bg-zinc-50">
      <header className="px-8 py-6 border-b border-zinc-200 bg-white">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-zinc-900">Uso & Billing</h1>
            <p className="text-sm text-zinc-500">Resumo de consumo OpenAI e Grok (xAI).</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="number"
              min="1"
              max="365"
              value={days}
              onChange={(event) => setDays(Number(event.target.value))}
              className="w-24 rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-700"
            />
            <button
              onClick={refreshOpenAI}
              disabled={state.openaiStatus === 'loading'}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition ${
                state.openaiStatus === 'loading'
                  ? 'bg-zinc-400 cursor-not-allowed'
                  : 'bg-zinc-900 hover:bg-zinc-800'
              }`}
            >
              <RefreshCw size={16} />
              Atualizar OpenAI
            </button>
            <button
              onClick={refreshXai}
              disabled={state.xaiStatus === 'loading'}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition ${
                state.xaiStatus === 'loading'
                  ? 'bg-zinc-400 cursor-not-allowed'
                  : 'bg-zinc-900 hover:bg-zinc-800'
              }`}
            >
              <RefreshCw size={16} />
              Atualizar Grok
            </button>
          </div>
        </div>
      </header>

      <div className="px-8 py-6 space-y-6">
        <UsageBlock
          title="OpenAI (GPT)"
          subtitle="Requer OPENAI_ADMIN_KEY (ou OPENAI_API_KEY) e opcional OPENAI_ORG_ID."
          data={state?.data?.openai}
          totalLabel="Total gasto (USD)"
          totalValue={formatUsd(openaiTotal)}
          error={state?.data?.openai?.error}
        />
        <UsageBlock
          title="Grok (xAI)"
          subtitle="Requer GROK_MANAGEMENT_KEY e GROK_TEAM_ID."
          data={state?.data?.xai}
          totalLabel="Saldo de creditos (USD)"
          totalValue={formatUsd(xaiBalance)}
          error={state?.data?.xai?.error}
          extraMetrics={[
            { label: 'Total Comprado', value: formatUsd(xaiPurchased) },
            { label: 'Total Gasto', value: formatUsd(xaiSpent) }
          ]}
        />
      </div>
    </div>
  );
}

export default UsageView;
