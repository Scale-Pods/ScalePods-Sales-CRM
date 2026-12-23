const N8N_BASE = (import.meta.env.VITE_N8N_WEBHOOK_BASE_URL as string | undefined) || '';

async function postWebhook(path: string, payload: unknown) {
  if (!N8N_BASE || N8N_BASE.includes('your-n8n-domain')) {
    return { ok: true, demo: true, message: `Demo mode: simulated n8n webhook ${path}` };
  }

  const res = await fetch(`${N8N_BASE.replace(/\/$/, '')}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`n8n webhook ${path} failed (${res.status})`);
  }
  return res.json().catch(() => ({ ok: true }));
}

export const n8nApi = {
  submitApolloLink: (apollo_url: string, country: string, industry: string) =>
    postWebhook('scalepods/apollo-ampleleads', { apollo_url, country, industry }),

  enrichLeads: (leads: Array<{ id: string; linkedin_url?: string | null; email?: string | null }>, enriched_by: string) =>
    postWebhook('scalepods/enrich-leads', { leads, enriched_by }),
};
