import crypto from 'crypto'
import webp from 'node-webpmux'

async function addExif(webpSticker, packname, author, categories = ["😊"], extra = {}) {
  const img = new webp.Image()
  const json = {
    "sticker-pack-id": crypto.randomBytes(32).toString("hex"),
    "sticker-pack-name": packname,
    "sticker-pack-publisher": author,
    emojis: categories,
    ...extra,
  }
  const exifAttr = Buffer.from([
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00,
    0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00,
  ])
  const jsonBuffer = Buffer.from(JSON.stringify(json), "utf8")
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

  if (!/webp/.test(mime) && q.mtype !== 'stickerMessage') {
    return conn.sendMessage(chatId, { text: `*🪪 Responde a un Sticker.*\n\nEjemplo: .wm hrz` }, { quoted: m })
  }

  try {
    let buffer = await q.download()
    if (!buffer) return conn.sendMessage(chatId, { text: `> ✖️ Error al descargar el sticker.` }, { quoted: m })

    // .wm hrz  o  .wm hrz | Angel Bot
    let raw = (text || args?.join(" ") || "").trim()
    let packname = raw.includes('|') ? raw.split('|')[0].trim() : (raw || "hrz")
    let author = raw.includes('|') ? raw.split('|')[1].trim() : (m.pushName || "Angel Bot")

    // 👇 Aquí estaba el bug, ahora sí le pasamos pack Y author
    let exifSticker = await addExif(buffer, packname, author)

    await conn.sendMessage(chatId, { sticker: exifSticker }, { quoted: m })
  } catch (e) {
    console.log("WM ERROR:", e)
    await conn.sendMessage(chatId, { text: `> ✖️ Error al procesar el sticker.` }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar', 'take']
export default handler