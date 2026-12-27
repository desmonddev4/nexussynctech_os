export function verifyPaystackSignature(
  rawBody: Buffer,
  headers: Record<string, string | undefined>,
  secrets: { webhookSecret?: string; secretKey?: string },
  now?: number,
): boolean;
