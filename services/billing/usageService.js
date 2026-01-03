const DAY_MS = 24 * 60 * 60 * 1000;

function buildQuery(params) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  });
  return query.toString();
}

async function safeJson(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

async function safeFetchJson(url, options) {
  const response = await fetch(url, options);
  const data = await safeJson(response);
  if (!response.ok) {
    const error = new Error(`Request failed: ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

function sumOpenAICosts(costsPayload) {
  const buckets = Array.isArray(costsPayload?.data)
    ? costsPayload.data
    : Array.isArray(costsPayload)
      ? costsPayload
      : [];
  let total = 0;
  for (const bucket of buckets) {
    const results = Array.isArray(bucket?.results) ? bucket.results : [];
    for (const result of results) {
      const amount = result?.amount?.value;
      if (typeof amount === 'number') {
        total += amount;
      } else if (typeof amount === 'string') {
        const parsed = Number(amount);
        if (!Number.isNaN(parsed)) total += parsed;
      }
    }
  }
  return total;
}

async function fetchOpenAIAll(url, headers, baseParams) {
  let allData = [];
  let page = null;
  let lastPayload = null;

  while (true) {
    const params = { ...baseParams };
    if (page) params.page = page;
    const query = buildQuery(params);
    const payload = await safeFetchJson(`${url}?${query}`, { headers });
    lastPayload = payload;
    const data = Array.isArray(payload?.data) ? payload.data : [];
    allData = allData.concat(data);
    if (!payload?.has_more || !payload?.next_page) break;
    page = payload.next_page;
  }

  if (!lastPayload) {
    return { object: 'page', data: [] };
  }

  return {
    ...lastPayload,
    data: allData,
    has_more: false,
    next_page: null
  };
}

async function fetchOpenAIUsage({ days }) {
  const apiKey = process.env.OPENAI_ADMIN_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return { configured: false, error: 'OPENAI_ADMIN_KEY missing' };
  }

  const now = Math.floor(Date.now() / 1000);
  const startTime = Math.floor((Date.now() - days * DAY_MS) / 1000);
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json'
  };
  if (process.env.OPENAI_ORG_ID) {
    headers['OpenAI-Organization'] = process.env.OPENAI_ORG_ID;
  }

  const costsParamsInterval = {
    start_time: startTime,
    end_time: now,
    interval: '1d'
  };

  const costsParamsBucket = {
    start_time: startTime,
    end_time: now,
    bucket_width: '1d',
    limit: days
  };

  const usageParams = {
    start_time: startTime,
    end_time: now,
    interval: '1d'
  };

  let costsData;
  try {
    costsData = await fetchOpenAIAll(
      'https://api.openai.com/v1/organization/costs',
      headers,
      costsParamsInterval
    );
  } catch (error) {
    costsData = await fetchOpenAIAll(
      'https://api.openai.com/v1/organization/costs',
      headers,
      costsParamsBucket
    );
  }

  const usageData = await fetchOpenAIAll(
    'https://api.openai.com/v1/organization/usage/completions',
    headers,
    usageParams
  );

  const totalCostUsd = sumOpenAICosts(costsData);

  return {
    configured: true,
    totalCostUsd,
    costs: costsData,
    usage: usageData
  };
}

async function fetchXaiUsage({ days }) {
  const managementKey = process.env.GROK_MANAGEMENT_KEY;
  const teamId = process.env.GROK_TEAM_ID;
  if (!managementKey || !teamId) {
    return { configured: false, error: 'GROK_MANAGEMENT_KEY or GROK_TEAM_ID missing' };
  }

  const headers = {
    Authorization: `Bearer ${managementKey}`,
    'Content-Type': 'application/json'
  };

  const base = `https://management-api.x.ai/v1/billing/teams/${teamId}`;

  try {
    // Tenta múltiplos endpoints possíveis
    let prepaid = null;
    let balanceData = null;

    // Tenta /prepaid/balance (histórico de mudanças)
    try {
      prepaid = await safeFetchJson(`${base}/prepaid/balance`, { headers });
    } catch (err) {
      console.warn('[Grok] /prepaid/balance failed:', err.message);
    }

    // Tenta /balance (pode ter saldo atual)
    try {
      balanceData = await safeFetchJson(`${base}/balance`, { headers });
    } catch (err) {
      console.warn('[Grok] /balance failed:', err.message);
    }

    // Se nenhum endpoint funcionou
    if (!prepaid && !balanceData) {
      throw new Error('No balance endpoints available');
    }

    // Usa balanceData se disponível, senão prepaid
    const data = balanceData || prepaid;

    // Tenta pegar o saldo atual de múltiplos campos possíveis
    let currentBalance = 0;
    if (balanceData?.balance?.val) {
      currentBalance = Math.abs(parseFloat(balanceData.balance.val)) / 100;
    } else if (balanceData?.remaining?.val) {
      currentBalance = Math.abs(parseFloat(balanceData.remaining.val)) / 100;
    } else if (typeof balanceData?.balance === 'number') {
      currentBalance = Math.abs(balanceData.balance) / 100;
    } else if (data?.balance?.val) {
      currentBalance = Math.abs(parseFloat(data.balance.val)) / 100;
    } else if (data?.remaining?.val) {
      currentBalance = Math.abs(parseFloat(data.remaining.val)) / 100;
    } else if (typeof data?.balance === 'number') {
      currentBalance = Math.abs(data.balance) / 100;
    }

    // Filtra mudanças dos últimos N dias
    const cutoffTime = new Date(Date.now() - days * DAY_MS).toISOString();
    const recentChanges = prepaid?.changes?.filter(
      change => change.createTime >= cutoffTime
    ) || [];

    // Calcula total comprado e gasto somando as mudanças
    const allChanges = prepaid?.changes || [];
    let totalPurchased = 0;
    let totalConsumed = 0;

    for (const change of allChanges) {
      const amount = change.amount?.val ? parseFloat(change.amount.val) / 100 : 0;
      if (change.changeOrigin === 'PURCHASE') {
        totalPurchased += Math.abs(amount);
      } else if (change.changeOrigin === 'CONSUMPTION' || change.changeOrigin === 'USAGE') {
        totalConsumed += Math.abs(amount);
      }
    }

    // Se não encontrou saldo mas tem mudanças, calcula: comprado - consumido
    if (currentBalance === 0 && totalPurchased > 0) {
      currentBalance = totalPurchased - totalConsumed;
    }

    // Se não tem consumo explícito mas tem total.val, usa ele pra calcular
    const totalVal = prepaid?.total?.val ? Math.abs(parseFloat(prepaid.total.val)) / 100 : 0;
    if (totalConsumed === 0 && totalPurchased > 0 && totalVal > 0 && totalVal < totalPurchased) {
      currentBalance = totalVal;
      totalConsumed = totalPurchased - totalVal;
    }

    return {
      configured: true,
      prepaid,
      balanceData,
      totalCreditsUsd: currentBalance,
      totalPurchasedUsd: totalPurchased,
      totalSpentUsd: totalConsumed,
      recentChanges,
      changeCount: recentChanges.length
    };
  } catch (error) {
    return {
      configured: true,
      error: error.message,
      errorData: error.data
    };
  }
}

async function getUsageSummary({ days = 30, provider } = {}) {
  const result = {
    openai: null,
    xai: null,
    errors: []
  };

  if (!provider || provider === 'openai') {
    try {
      result.openai = await fetchOpenAIUsage({ days });
    } catch (error) {
      result.openai = { configured: false, error: error.message, data: error.data };
      result.errors.push({ provider: 'openai', message: error.message });
    }
  }

  if (!provider || provider === 'xai') {
    try {
      result.xai = await fetchXaiUsage({ days });
    } catch (error) {
      result.xai = { configured: false, error: error.message, data: error.data };
      result.errors.push({ provider: 'xai', message: error.message });
    }
  }

  return result;
}

module.exports = {
  getUsageSummary
};
