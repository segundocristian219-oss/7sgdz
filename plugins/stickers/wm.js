import crypto from 'crypto'

const BOT_NAME = "Angel Bot • Michelle"

// Intentamos cargar webpmux, pero si no está instalado, igual jala sin packname
let webp = null
try {
  webp = (await import('node-webpmux')).default
} catch {}

async function addExif(stickerBuffer, packname = '') {
  if (!webp) return stickerBuffer
  const img = new webp.Image()
  await img.load(stickerBuffer)
  const json = {
    'sticker-pack-id': crypto.randomBytes(32).toString('hex'),
    'sticker-pack-name': packname,
    'sticker-pack-publisher': BOT_NAME,
    emojis: ['🔥', '💙', '🥺']
  }
  const jsonBuf = Buffer.from(JSON.stringify(json), 'utf8')
  const exif = Buffer.concat([
    Buffer.from([
      0x49, 0x49, 0x2A, 0x00,
      0x08, 0x00, 0x00, 0x00,
      0x01, 0x00,
      0x41, 0x57,
      0x07, 0x00,
      0x00, 0x00,
      0x00, 0x00,
      0x16, 0x00, 0x00, 0x00
    ]),
    jsonBuf
  ])
  exif.writeUIntLE(jsonBuf.length, 14, 4)
  img.exif = exif
  return img.save(null, { lossless: true, quality: 100 })
}

let handler = async (m, { conn, args }) => {
  const chatId = m.chat || m.key?.remoteJid

  try {
    await conn.sendMessage(chatId, { react: { text: "⏳", key: m.key } })
  } catch {}

  try {
    // Sacamos el mensaje citado como lo hace tu bot
    let ctx = m.message?.extendedTextMessage?.contextInfo
    let quotedMsg = ctx?.quotedMessage
    if (!quotedMsg) {
      return conn.sendMessage(chatId, { text: "*Responde a un Sticker para cambiar el Wm*\n\nEjemplo:\n.wm Mi Pack" }, { quoted: m })
    }

    // Desenvolvemos viewOnce si viene así
    let unwrap = (msg) => {
      let n = msg
      while (n?.viewOnceMessage?.message || n?.viewOnceMessageV2?.message || n?.ephemeralMessage?.message) {
        n = n.viewOnceMessage?.message || n.viewOnceMessageV2?.message || n.ephemeralMessage?.message
      }
      return n
    }
    let target = unwrap(quotedMsg)
    if (!target?.stickerMessage) {
      return conn.sendMessage(chatId, { text: "*Responde a un Sticker para cambiar el Wm*" }, { quoted: m })
    }

    let text = (args?.join(" ") || "").trim()
    let packname = text || m.pushName || "Usuario"

    // Bajamos el sticker
    let media = null
    if (conn.downloadMediaMessage) {
      try {
        let quoted = { key: { remoteJid: chatId, id: ctx.stanzaId, participant: ctx.participant }, message: quotedMsg }
        media = await conn.downloadMediaMessage(quoted)
      } catch {}
    }
    if (!media && conn.downloadContentFromMessage) {
      let stream = await conn.downloadContentFromMessage(target.stickerMessage, "sticker")
      let chunks = []
      for await (let chunk of stream) chunks.push(chunk)
      media = Buffer.concat(chunks)
    }
    if (!media || !Buffer.isBuffer(media)) throw new Error("No pude bajar el sticker")

    let buffer = await addExif(media, packname)

    await conn.sendMessage(chatId, { sticker: buffer }, { quoted: m })
    try {
      await conn.sendMessage(chatId, { react: { text: "✅", key: m.key } })
    } catch {}

  } catch (e) {
    console.log("WM ERROR:", e.message)
    await conn.sendMessage(chatId, { text: "*Ocurrió un error al procesar el sticker*" }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar', 'robarsticker']
export default handler