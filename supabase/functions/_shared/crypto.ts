const encoder = new TextEncoder();
const decoder = new TextDecoder();

function decodeBase64(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function encodeBase64(value: Uint8Array): string {
  let binary = "";
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function getEncryptionKey(): Promise<CryptoKey> {
  const encoded = Deno.env.get("SURE_CREDENTIAL_ENCRYPTION_KEY");
  if (!encoded) throw new Error("Missing SURE_CREDENTIAL_ENCRYPTION_KEY");
  const raw = decodeBase64(encoded);
  if (raw.length !== 32) {
    throw new Error("SURE_CREDENTIAL_ENCRYPTION_KEY must be a base64-encoded 32-byte key");
  }
  return crypto.subtle.importKey("raw", raw.buffer as ArrayBuffer, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function encryptSecret(secret: string): Promise<{
  ciphertext: string;
  iv: string;
}> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await getEncryptionKey();
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(secret),
  );
  return {
    ciphertext: encodeBase64(new Uint8Array(encrypted)),
    iv: encodeBase64(iv),
  };
}

export async function decryptSecret(ciphertext: string, iv: string): Promise<string> {
  const key = await getEncryptionKey();
  const ivBytes = new Uint8Array(decodeBase64(iv));
  const ciphertextBytes = new Uint8Array(decodeBase64(ciphertext));
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: ivBytes.buffer as ArrayBuffer },
    key,
    ciphertextBytes.buffer as ArrayBuffer,
  );
  return decoder.decode(decrypted);
}
