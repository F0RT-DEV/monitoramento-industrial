export async function notifyReadingWebhook(reading: unknown): Promise<void> {
  const url = process.env.N8N_WEBHOOK_URL;

  if (!url) return;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reading),
      signal: AbortSignal.timeout(3000),
    });

    if (!response.ok) {
      console.error(`Webhook n8n respondeu ${response.status}`);
    }
  } catch (error) {
    
    console.error("Falha ao chamar webhook do n8n:", (error as Error).message);
  }
}