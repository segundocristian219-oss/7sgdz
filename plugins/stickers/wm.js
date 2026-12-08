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

  // 👇 AQUÍ ESTÁ LA CLAVE: tu bot usa m.quoted, no contextInfo crudo
  let q = m.quoted || m
  console.log("WM DEBUG mtype:", q?.mtype, "tiene download:", typeof q?.download)

  if (!q || q.mtype !== 'stickerMessage') {
    return conn.sendMessage(chatId, { text: `⚠️ *Responde a un Sticker*\n\n1. Deja presionado un sticker\n2. Dale Responder\n3. Escribe: .wm hrz` }, { quoted: m })
  }

  try { await conn.sendMessage(chatId, { react: { text: "⏳", key: m.key } }) } catch {}

  try {
    let packname = (args?.join(" ") || "").trim() || "hrz"
    let media = null

    // FORMA QUE SÍ USA TU BOT
    if (typeof q.download === 'function') {
      try {
        media = await q.download()
        console.log("WM download() OK, tamaño:", media?.length)
      } catch (e) {
        console.log("WM download() falló:", e.message)
      }
    }

    // Si esa falla, intentamos la de Baileys crudo
    if (!media || !media.length) {
      try {
        let ctx = m.message?.extendedTextMessage?.contextInfo
        let quotedObj = {
          key: { remoteJid: chatId, id: ctx?.stanzaId, participant: ctx?.participant, fromMe: false },
          message: ctx?.quotedMessage
        }
        if (conn.downloadMediaMessage) media = await conn.downloadMediaMessage(quotedObj)
      } catch (e) {
        console.log("WM fallback falló:", e.message)
      }
    }

    if (!media || !media.length) {
      return conn.sendMessage(chatId, { text: `❌ No pude bajar ese sticker.\n\nPrueba con otro sticker, que no sea de los que se mueven.` }, { quoted: m })
    }

    let buffer = await addExif(media, packname)
    await conn.sendMessage(chatId, { sticker: buffer }, { quoted: m })
    try { await conn.sendMessage(chatId, { react: { text: "✅", key: m.key } }) } catch {}

  } catch (e) {
    console.log("WM ERROR REAL:", e)
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}` }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar', 'robarsticker']
export default handler