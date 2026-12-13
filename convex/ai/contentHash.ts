import { messageToPlainText } from "./messageText";

export async function hashMessageContent(body: string): Promise<string> {
  const plain = messageToPlainText(body);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(plain),
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
