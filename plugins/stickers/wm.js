import crypto from 'crypto'

const BOT_NAME = "Angel Bot • Michelle"

let webp = null
try {
  webp = (await import('node-webpmux')).default
} catch {}

async function addExif(stickerBuffer, packname = '') {
  if (!webp) return stickerBuffer
  try {
    const img = new webp.Image()
    await img.load(stickerBuffer)
    const json = {
      'sticker-pack-id': crypto.randomBytes(32).toString('hex'),
      'sticker-pack-name': packname,
      'sticker-pack-publisher': BOT_NAME,
      emojis: ['🔥']
    }
    const jsonBuf = Buffer.from(JSON.stringify(json), 'utf8')
    const exif = Buffer.concat([
      Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]),
      jsonBuf
    ])
    exif.writeUIntLE(jsonBuf.length, 14, 4)
    img.exif = exif
    return await img.save(null, { lossless: true, quality: 100 })
  } catch (e) {
    console.log("EXIF falló, mando sin exif:", e.message)
    return stickerBuffer
  }
}

let handler = async (m, { conn, args }) => {
  const chatId = m.chat || m.key?.remoteJid

  let ctx = m.message?.extendedTextMessage?.contextInfo
  let quotedMsg = ctx?.quotedMessage
  if (!quotedMsg) {
    return conn.sendMessage(chatId, { text: `⚠️ *Responde a un Sticker*\n\n1. Deja presionado un sticker\n2. Dale Responder\n3. Escribe: .wm hrz` }, { quoted: m })
  }

  let unwrap = (msg) => {
    let n = msg
    while (n?.viewOnceMessage?.message || n?.viewOnceMessageV2?.message || n?.ephemeralMessage?.message) {
      n = n.viewOnceMessage?.message || n.viewOnceMessageV2?.message || n.ephemeralMessage?.message
    }
    return n
  }
  let target = unwrap(quotedMsg)
  if (!target?.stickerMessage) {
    return conn.sendMessage(chatId, { text: `⚠️ Eso no es un sticker.\n\nResponde a un sticker, no a un texto o una imagen.` }, { quoted: m })
  }

  try {
    await conn.sendMessage(chatId, { react: { text: "⏳", key: m.key } })
  } catch {}

  try {
    let packname = (args?.join(" ") || "").trim() || "hrz"

    // Bajamos el sticker directo del mensaje citado, sin depender de downloadMediaMessage
    let media = null
    try {
      let stream = await conn.downloadContentFromMessage(target.stickerMessage, "sticker")
      let chunks = []
      for await (let chunk of stream) chunks.push(chunk)
      media = Buffer.concat(chunks)
    } catch (e) {
      console.log("downloadContent falló:", e.message)
    }

    if (!media || !media.length) {
      return conn.sendMessage(chatId, { text: `❌ No pude bajar ese sticker. Intenta con otro sticker, que no sea animado.` }, { quoted: m })
    }

    let buffer = await addExif(media, packname)
    await conn.sendMessage(chatId, { sticker: buffer }, { quoted: m })

    try { await conn.sendMessage(chatId, { react: { text: "✅", key: m.key } }) } catch {}
  } catch (e) {
    console.log("WM ERROR REAL:", e)
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}\n\nAsegúrate de responder a un sticker.` }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar', 'robarsticker']
export default handler