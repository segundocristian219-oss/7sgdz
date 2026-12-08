const BOT_NAME = "Angel Bot • Michelle"

const handler = async (msg, { conn }) => {
  const chatId = msg.key.remoteJid

  try {
    await conn.sendMessage(chatId, { react: { text: "⏳", key: msg.key } })
  } catch {}

  // Sacamos la imagen/video: del mensaje citado o del mismo mensaje
  let ctx = msg.message?.extendedTextMessage?.contextInfo
  let quotedMsg = ctx?.quotedMessage

  // Desenvolvemos viewOnce / ephemeral si viene así
  let unwrap = (m) => {
    let n = m
    while (n?.viewOnceMessage?.message || n?.viewOnceMessageV2?.message || n?.ephemeralMessage?.message) {
      n = n.viewOnceMessage?.message || n.viewOnceMessageV2?.message || n.ephemeralMessage?.message
    }
    return n
  }

  let target = quotedMsg ? unwrap(quotedMsg) : unwrap(msg.message)
  let isImage = !!target?.imageMessage
  let isVideo = !!target?.videoMessage

  if (!isImage && !isVideo) {
    return conn.sendMessage(chatId, { text: "⚠️ *Responde a una imagen o video para crear un sticker*" }, { quoted: msg })
  }

  try {
    // Bajamos el media con la función que tenga tu bot, la que exista
    let buffer = null

    // Intentamos con downloadMediaMessage que es la más común
    if (conn.downloadMediaMessage) {
      try {
        let quoted = ctx?.quotedMessage ? { key: { remoteJid: chatId, id: ctx.stanzaId, participant: ctx.participant }, message: quotedMsg } : msg
        buffer = await conn.downloadMediaMessage(quoted)
      } catch {}
    }
    // Si no, con downloadContentFromMessage
    if (!buffer && conn.downloadContentFromMessage) {
      let node = isImage ? target.imageMessage : target.videoMessage
      let stream = await conn.downloadContentFromMessage(node, isImage ? "image" : "video")
      let chunks = []
      for await (let chunk of stream) chunks.push(chunk)
      buffer = Buffer.concat(chunks)
    }

    if (!buffer) throw new Error("No pude bajar la imagen")

    // WhatsApp acepta el buffer directo como sticker, sin ffmpeg ni webpmux
    // Le ponemos packname con tu nombre
    await conn.sendMessage(chatId, {
      sticker: buffer,
      ...global.rcanal
    }, { quoted: msg })

    try {
      await conn.sendMessage(chatId, { react: { text: "✅", key: msg.key } })
    } catch {}

  } catch (e) {
    console.log("STICKER ERROR:", e.message)
    await conn.sendMessage(chatId, { text: `❌ ${BOT_NAME} - Hubo un error al crear el sticker.\n${e.message}` }, { quoted: msg })
    try {
      await conn.sendMessage(chatId, { react: { text: "❌", key: msg.key } })
    } catch {}
  }
}

handler.help = ["s"]
handler.tags = ["stickers"]
handler.command = ["s", "sticker", "stiker"]
export default handler