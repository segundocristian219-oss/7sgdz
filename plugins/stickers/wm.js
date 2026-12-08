import crypto from 'crypto'

async function addExif(webp, webpSticker, packname, author) {
  const img = new webp.Image()
  const stickerPackId = crypto.randomBytes(32).toString('hex')
  const json = {
    'sticker-pack-id': stickerPackId,
    'sticker-pack-name': packname,
    'sticker-pack-publisher': author,
    emojis: ['✨', '❀', '💫']
  }
  const exifAttr = Buffer.from([
    0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x16, 0x00, 0x00, 0x00
  ])
  const jsonBuffer = Buffer.from(JSON.stringify(json), 'utf8')
  const exif = Buffer.concat([exifAttr, jsonBuffer])
  exif.writeUIntLE(jsonBuffer.length, 14, 4)
  await img.load(webpSticker)
  img.exif = exif
  return await img.save(null)
}

let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m

  // 👇 Así sí detecta el sticker en tu bot
  let mime = q.msg?.mimetype || q.mimetype || ''
  let isSticker = q.mtype === 'stickerMessage' || /webp/.test(mime)

  if (!isSticker) {
    return conn.sendMessage(chatId, { text: `✿ Responde a un sticker para cambiarle el WM\n\nEjemplo: .wm hrz` }, { quoted: m })
  }

  try {
    // 👇 Import adentro, para que no tumbe el archivo si no está instalada
    let mod = await import('node-webpmux').catch(() => null)
    let webp = mod?.default || mod
    if (!webp) {
      return conn.sendMessage(chatId, { text: `❌ Falta node-webpmux\nEn Console con el servidor prendido pon:\nnpm install node-webpmux` }, { quoted: m })
    }

    // 👇 text puede venir undefined, por eso el ||
    let raw = (text || args?.join(" ") || "").replace(/^\.?wm\s*/i, "").trim()
    let [packname, author] = raw.split('|').map(v => v.trim())
    if (!packname) packname = 'hrz'
    if (!author) author = m.pushName || 'Angel Bot'

    let media = await q.download()
    if (!media) return conn.sendMessage(chatId, { text: `✖️ No pude descargar el sticker.` }, { quoted: m })

    let buffer = await addExif(webp, media, packname, author)
    await conn.sendMessage(chatId, { sticker: buffer }, { quoted: m })
    await conn.sendMessage(chatId, { text: `✅ WM listo: *${packname}*` }, { quoted: m })

  } catch (e) {
    console.log("WM ERROR:", e)
    await conn.sendMessage(chatId, { text: `✖️ Error: ${e.message}` }, { quoted: m })
  }
}

handler.help = ['wm']
handler.tags = ['sticker']
handler.command = ['wm', 'take', 'robarsticker']
export default handler