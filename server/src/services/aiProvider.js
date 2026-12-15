import { env } from '../config/environment.js';

export const aiConfigured = () => Boolean(env.ai.apiKey);

export async function completePrompt({ system, prompt, temperature = 0.4, maxTokens = 700 }) {
  if (!aiConfigured()) {
    return { content: null, fallback: true, reason: 'AI_API_KEY is not configured' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(`${env.ai.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.ai.apiKey}`,
      },
      body: JSON.stringify({
        model: env.ai.model,
        temperature,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: prompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return { content: null, fallback: true, reason: `AI provider returned ${response.status}` };
    }

    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;
    return content
      ? { content: String(content).trim(), fallback: false, reason: null }
      : { content: null, fallback: true, reason: 'AI provider returned an empty response' };
  } catch (error) {
    return { content: null, fallback: true, reason: error.name === 'AbortError' ? 'AI provider timed out' : error.message };
  } finally {
    clearTimeout(timeout);
  }
}
