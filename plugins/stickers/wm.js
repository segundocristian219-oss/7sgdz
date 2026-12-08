import crypto from 'crypto'
import webp from 'node-webpmux'

async function addExif(webpSticker, packname, author) {
  const img = new webp.Image()
  const json = {
    'sticker-pack-id': crypto.randomBytes(32).toString('hex'),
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
  let mime = q.msg?.mimetype || q.mimetype || ''
  let isSticker = q.mtype === 'stickerMessage' || /webp/.test(mime)

  if (!isSticker) {
    return conn.sendMessage(chatId, { text: `✿ Responde a un sticker para cambiarle el WM\n\nEjemplo: .wm hrz` }, { quoted: m })
  }

  try {
    let raw = (text || args?.join(" ") || "").replace(/^\.?wm\s*/i, "").trim()
    let [packname, author] = raw.split('|').map(v => v.trim())
    if (!packname) packname = 'hrz'
    if (!author) author = m.pushName || 'Angel Bot'

    let media = await q.download()
    let buffer = await addExif(media, packname, author)

    await conn.sendMessage(chatId, { sticker: buffer }, { quoted: m })
  } catch (e) {
    console.log('WM ERROR:', e)
    await conn.sendMessage(chatId, { text: `✖️ Error al procesar el sticker.` }, { quoted: m })
  }
}

handler.help = ['wm']
handler.tags = ['sticker']
handler.command = ['wm', 'take', 'robarsticker']
export default handler