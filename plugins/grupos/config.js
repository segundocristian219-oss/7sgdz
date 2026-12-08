const BOT_NAME = "Angel Bot • Michelle"

let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  // Si es privado, no hace nada porque esto es solo grupos
  if (!chatId?.endsWith("@g.us")) {
    return conn.sendMessage(chatId, { text: `❌ ${BOT_NAME} - Esto solo funciona en grupos.` }, { quoted: m })
  }

  // Texto robusto: funciona con m.text, m.body, caption, etc.
  let raw = (text || m.text || m.body || m.message?.conversation || m.message?.extendedTextMessage?.text || "").toLowerCase()
  let full = (args?.join(" ") || "").toLowerCase()
  let completo = raw + " " + full

  let abrir = /(abrir|open)/.test(completo)
  let cerrar = /(cerrar|close)/.test(completo)

  if (!abrir && !cerrar) {
    return conn.sendMessage(chatId, { text: `🔧 ${BOT_NAME}\n\nUsa:\n.grupo abrir - para abrir el grupo\n.grupo cerrar - para cerrarlo` }, { quoted: m })
  }

  try {
    await conn.groupSettingUpdate(chatId, abrir ? "not_announcement" : "announcement")
  } catch (e) {
    console.log("CONFIG ERROR:", e.message)
    return conn.sendMessage(chatId, { text: `❌ ${BOT_NAME} - No pude cambiar el grupo. Asegúrate de que yo sea admin del grupo.` }, { quoted: m })
  }

  // Mandamos sticker, pero si falla el sticker, igual mandamos texto para que no se quede sin responder
  try {
    const res = await fetch("https://cdn.russellxz.click/9b99dd72.webp")
    const buf = Buffer.from(await res.arrayBuffer())
    await conn.sendMessage(chatId, { sticker: buf }, { quoted: m })
  } catch (e) {
    console.log("Sticker falló, mando solo texto:", e.message)
  }

  await conn.sendMessage(chatId, {
    text: abrir ? `✅ ${BOT_NAME} - Grupo ABIERTO\nTodos pueden escribir ahora.` : `🔒 ${BOT_NAME} - Grupo CERRADO\nSolo admins pueden escribir.`
  }, { quoted: m })

  try {
    await conn.sendMessage(chatId, { react: { text: "✅", key: m.key } })
  } catch {}
}

handler.help = ["grupo abrir", "grupo cerrar"]
handler.tags = ["GRUPOS"]
handler.command = ["grupo", "abrir", "cerrar", "open", "close"]
handler.group = true
handler.admin = true
export default handler