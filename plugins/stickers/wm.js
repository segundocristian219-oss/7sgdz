import crypto from 'crypto'

async function addExif(webp, webpSticker, packname, author) {
  const img = new webp.Image()
  const json = {
    "sticker-pack-id": crypto.randomBytes(32).toString("hex"),
    "sticker-pack-name": packname,
    "sticker-pack-publisher": author,
    emojis: ["🔥"],
  }
  const exifAttr = Buffer.from([0x49,0x49,0x2a,0x00,0x08,0x00,0x00,0x00,0x01,0x00,0x41,0x57,0x07,0x00,0x00,0x00,0x00,0x00,0x16,0x00,0x00,0x00])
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
  let isSticker = q.mtype === 'stickerMessage' || q.msg?.mimetype === 'image/webp'
  if (!isSticker) {
    return conn.sendMessage(chatId, { text: `*🪪 Responde a un Sticker.*\nEjemplo: .wm hrz` }, { quoted: m })
  }
  try {
    let mod = await import('node-webpmux').catch(() => null)
    let webp = mod?.default || mod
    if (!webp) return conn.sendMessage(chatId, { text: `❌ Falta node-webpmux\nEn Console pon: npm install node-webpmux` }, { quoted: m })

    let buffer = await q.download()
    let raw = (text || args?.join(" ") || "").replace(/^\.?wm\s*/i, "").trim()
    let packname = raw.includes('|') ? raw.split('|')[0].trim() : (raw || "hrz")
    let author = raw.includes('|') ? raw.split('|')[1].trim() : (m.pushName || "Angel Bot")

    let exifSticker = await addExif(webp, buffer, packname, author)
    await conn.sendMessage(chatId, { sticker: exifSticker }, { quoted: m })
    await conn.sendMessage(chatId, { text: `✅ WM listo: *${packname}*` }, { quoted: m })
  } catch (e) {
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}` }, { quoted: m })
  }
}
handler.help = ['wm']
handler.tags = ['sticker']
handler.command = ['wm', 'robar']
export default handler