const BOT_NAME = "Angel Bot • Michelle"

let handler = async (m, { conn }) => {
  const chatId = m.chat || m.key?.remoteJid

  try { await conn.sendMessage(chatId, { react: { text: "⏳", key: m.key } }) } catch {}

  // 👇 AQUÍ ESTÁ LA CLAVE: tu bot usa m.quoted, no contextInfo crudo
  let q = m.quoted || m
  console.log("STICKER DEBUG mtype:", q?.mtype, "tiene download:", typeof q?.download)

  if (!q || (q.mtype !== 'imageMessage' && q.mtype !== 'videoMessage' && q.mtype !== 'stickerMessage')) {
    // Si no es citado, checamos si la imagen viene en el mismo mensaje
    if (m.mtype === 'imageMessage' || m.mtype === 'videoMessage') {
      q = m
    } else {
      return conn.sendMessage(chatId, { text: "⚠️ *Responde a una imagen o video para crear un sticker*\n\n1. Deja presionada una foto\n2. Dale Responder\n3. Escribe: .s" }, { quoted: m })
    }
  }

  try {
    let media = null

    // FORMA 1: La que sí usa tu bot
    if (typeof q.download === 'function') {
      try {
        media = await q.download()
        console.log("STICKER download() OK, tamaño:", media?.length)
      } catch (e) {
        console.log("STICKER download() falló:", e.message)
      }
    }

    // FORMA 2: Si la 1 falla, Baileys crudo
    if (!media || !media.length) {
      try {
        let ctx = m.message?.extendedTextMessage?.contextInfo
        let quotedObj = {
          key: { remoteJid: chatId, id: ctx?.stanzaId, participant: ctx?.participant, fromMe: false },
          message: ctx?.quotedMessage
        }
        if (conn.downloadMediaMessage) media = await conn.downloadMediaMessage(quotedObj)
      } catch (e) {
        console.log("STICKER fallback falló:", e.message)
      }
    }

    if (!media || !media.length) {
      return conn.sendMessage(chatId, { text: `❌ ${BOT_NAME} - No pude bajar la imagen.\n\nPrueba reenviando la foto y respondiéndola de nuevo, que no sea de una sola vista.` }, { quoted: m })
    }

    // Si es video, solo mandamos los primeros segundos como sticker
    await conn.sendMessage(chatId, { sticker: media }, { quoted: m })
    try { await conn.sendMessage(chatId, { react: { text: "✅", key: m.key } }) } catch {}

  } catch (e) {
    console.log("STICKER ERROR REAL:", e)
    await conn.sendMessage(chatId, { text: `❌ ${BOT_NAME} - Hubo un error al crear el sticker.\n${e.message}` }, { quoted: m })
  }
}

handler.help = ["s"]
handler.tags = ["stickers"]
handler.command = ["s", "sticker", "stiker"]
export default handler