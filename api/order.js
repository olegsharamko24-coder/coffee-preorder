export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const botToken = process.env.BOT_TOKEN;
  const chatId = process.env.CHAT_ID || "635120931";

  if (!botToken) {
    return res.status(500).json({ ok: false, error: "Missing BOT_TOKEN env variable" });
  }

  const { text, orderId } = req.body || {};
  if (!text) {
    return res.status(400).json({ ok: false, error: "Order text is required" });
  }

  const safeOrderId = String(orderId || "new");

  const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      reply_markup: {
        inline_keyboard: [
          [
            { text: "👨‍🍳 Прийняти", callback_data: `accept:${safeOrderId}` },
            { text: "❌ Відмовити", callback_data: `reject:${safeOrderId}` }
          ],
          [
            { text: "🔔 Готово до видачі", callback_data: `ready:${safeOrderId}` }
          ]
        ]
      }
    })
  });

  const data = await tgRes.json();
  if (!tgRes.ok || !data.ok) {
    return res.status(500).json({ ok: false, error: data.description || "Telegram API error" });
  }

  return res.status(200).json({ ok: true, messageId: data.result.message_id });
}
