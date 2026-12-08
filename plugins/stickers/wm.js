import crypto from 'crypto'

let webp = null
try { webp = (await import('node-webpmux')).default } catch {}

let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m
  // Acepta sticker, imagen o video
  let mime = q.mimetype || q.msg?.mimetype || ''
  let isSticker = q.mtype === 'stickerMessage' || mime === 'image/webp'
  let isImage = q.mtype === 'imageMessage' || mime.startsWith('image/')
  
  if (!isSticker && !isImage) {
    return conn.sendMessage(chatId, { text: `⚠️ *WM - Responde a un Sticker*\n\nEjemplo: .wm hrz` }, { quoted: m })
  }

  try {
    let raw = (text || args?.join(" ") || "").replace(/^\.?wm\s*/i, "").trim()
    let packname = raw || "hrz"

    let media = await q.download()
    let buffer = media

    if (webp) {
      const img = new webp.Image()
      await img.load(media)
      const json = {
        'sticker-pack-id': crypto.randomBytes(32).toString('hex'),
        'sticker-pack-name': packname, // <- Este es el que sale abajo como "danisita"
        'sticker-pack-publisher': 'Angel Bot • Michelle',
        emojis: ['🔥']
      }
      const jsonBuf = Buffer.from(JSON.stringify(json), 'utf8')
      const exif = Buffer.concat([
        Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]),
        jsonBuf
      ])
      exif.writeUIntLE(jsonBuf.length, 14, 4)
      img.exif = exif
      buffer = await img.save(null, { lossless: true })
    }

    await conn.sendMessage(chatId, { sticker: buffer }, { quoted: m })
    await conn.sendMessage(chatId, { text: `✅ WM listo: *${packname}*\nDale clic al sticker nuevo y abajo debe decir ${packname}` }, { quoted: m })

  } catch (e) {
    await conn.sendMessage(chatId, { text: `❌ Error WM: ${e.message}` }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar']
export default handler