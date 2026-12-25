import "server-only";
/** Sends through Resend when configured. Returns whether a message was really handed over. */
export async function sendMail(to: string, subject: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY, from = process.env.MAIL_FROM;
  if (!key || !from) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ from, to, subject, text }) });
    if (!r.ok) console.error("Email was not accepted", r.status);
    return r.ok;
  } catch (e) {
    console.error("Email failed", e);
    return false;
  }
}
