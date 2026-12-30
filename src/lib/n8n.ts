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

export const n8nBaseUrl = N8N_BASE;

export const n8nApi = {
  submitApolloLink: (apollo_url: string, country: string, industry: string) =>
    postWebhook('scalepods/apollo-ampleleads', { apollo_url, country, industry }),

  enrichLeads: (leads: Array<{ id: string; linkedin_url?: string | null; email?: string | null }>, enriched_by: string) =>
    postWebhook('scalepods/enrich-leads', { leads, enriched_by }),

  sendTestAiBotLead: () =>
    postWebhook('scalepods/ai-bot-leads', {
      channel: 'whatsapp',
      first_name: 'Aarav',
      last_name: 'Mehta',
      email: `aarav.${Date.now()}@acme-test.io`,
      phone: '+919820012345',
      company_name: 'Acme Corp',
      country: 'India',
    }),

  sendTestWebsiteLead: () =>
    postWebhook('scalepods/website-leads', {
      name: 'Sophia Lee',
      email: `sophia.${Date.now()}@growthlabs-test.co`,
      phone: '+14155550199',
      company: 'GrowthLabs',
      country: 'USA',
      page_url: 'https://scalepods.ai/contact',
    }),

  syncGoogleSheets: () => postWebhook('scalepods/sync-sheets', { triggered_at: new Date().toISOString() }),

  sendWhatsAppFollowUp: (phone: string, name: string, message: string, link?: string) =>
    postWebhook('scalepods/send-whatsapp', { phone, name, message, link }),

  triggerDialnexaCall: (phone: string, name: string, lead_id: string) =>
    postWebhook('scalepods/dialnexa-call', { phone, name, lead_id }),
};
