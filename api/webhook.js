export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(200).send("OK");
  }

  const botToken = process.env.BOT_TOKEN;
  const update = req.body || {};
  const callback = update.callback_query;

  if (!callback || !botToken) {
    return res.status(200).json({ ok: true });
  }

  const data = callback.data || "";
  const msg = callback.message;
  const chatId = msg?.chat?.id;
  const messageId = msg?.message_id;
  const originalText = msg?.text || "";
  const baristaName = callback.from?.first_name || callback.from?.username || "Бариста";
  const orderId = data.includes(":") ? data.split(":")[1] : "";

  let statusLabel = "";
  let toastText = "";

  if (data.startsWith("accept:")) {
    statusLabel = `👨‍🍳 ПРИЙНЯТО В РОБОТУ (${baristaName})`;
    toastText = "Замовлення прийнято в роботу";
  } else if (data.startsWith("reject:")) {
    statusLabel = `❌ ВІДМОВЛЕНО У ВИКОНАННІ (${baristaName})`;
    toastText = "Замовлення відхилено";
  } else if (data.startsWith("ready:")) {
    statusLabel = `🔔 ГОТОВО ДО ВИДАЧІ (${baristaName})`;
    toastText = "Замовлення готове до видачі";
  } else {
    await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ callback_query_id: callback.id })
    });
    return res.status(200).json({ ok: true });
  }

  const cleanText = originalText.replace(/\n\n📌 Статус:.*$/s, "");
  const updatedText = `${cleanText}\n\n📌 Статус: ${statusLabel}`;

  if (chatId && messageId) {
    await fetch(`https://api.telegram.org/bot${botToken}/editMessageText`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId,
        text: updatedText,
        reply_markup: {
          inline_keyboard: [
            [
              { text: "👨‍🍳 Прийняти", callback_data: `accept:${orderId}` },
              { text: "❌ Відмовити", callback_data: `reject:${orderId}` }
            ],
            [
              { text: "🔔 Готово до видачі", callback_data: `ready:${orderId}` }
            ]
          ]
        }
      })
    });
  }

  await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      callback_query_id: callback.id,
      text: toastText,
      show_alert: false
    })
  });

  return res.status(200).json({ ok: true });
}
