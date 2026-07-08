import { env } from '../config/env';

export async function verifyTurnstileToken(token: string): Promise<boolean> {
  if (!env.cloudflareTurnstileSecretKey) {
    return true;
  }

  try {
    const formData = new URLSearchParams();
    formData.append('secret', env.cloudflareTurnstileSecretKey);
    formData.append('response', token);

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
    });

    const data = (await response.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
