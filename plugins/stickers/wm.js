import crypto from 'crypto'

let webp = null
let Sticker = null
try {
  let mod = await import('wa-sticker-formatter')
  Sticker = mod.Sticker || mod.default?.Sticker || mod.default || null
} catch {}
try { webp = (await import('node-webpmux')).default } catch {}

let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m
  let isSticker = q.mtype === 'stickerMessage' || q.msg?.mimetype === 'image/webp'
  let isImage = q.mtype === 'imageMessage' || q.msg?.mimetype?.startsWith('image/')
  if (!isSticker && !isImage) {
    return conn.sendMessage(chatId, { text: `⚠️ *Responde a un Sticker*\nEjemplo: .wm hrz` }, { quoted: m })
  }
  try {
    let raw = (text || args?.join(" ") || "").replace(/^\.?wm\s*/i, "").trim()
    let packname = raw || "hrz"

    let media = await q.download()
    let buffer = media

    // 1. Si tienes formatter, úsalo
    if (Sticker) {
      let st = new Sticker(media, { pack: packname, author: "Angel Bot • Michelle", type: 'full', quality: 90 })
      buffer = await st.toBuffer()
    }
    // 2. Si no, usa webpmux que sí tienes instalado
    else if (webp) {
      const img = new webp.Image()
      await img.load(media)
      const json = {
        'sticker-pack-id': crypto.randomBytes(32).toString('hex'),
        'sticker-pack-name': packname,
        'sticker-pack-publisher': 'Angel Bot • Michelle',
        'sticker-pack-publisher-email': '',
        'sticker-pack-publisher-website': '',
        'android-app-store-link': '',
        'ios-app-store-link': '',
        emojis: ['🔥']
      }
      const jsonBuf = Buffer.from(JSON.stringify(json), 'utf8')
      const exif = Buffer.concat([
        Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]),
        jsonBuf
      ])
      exif.writeUIntLE(jsonBuf.length, 14, 4)
      img.exif = exif
      buffer = await img.save(null)
    }

    await conn.sendMessage(chatId, { sticker: buffer }, { quoted: m })
    await conn.sendMessage(chatId, { text: `✅ WM listo: *${packname}*\nDale clic al sticker nuevo` }, { quoted: m })
  } catch (e) {
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}` }, { quoted: m })
  }
}
handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar']
export default handler