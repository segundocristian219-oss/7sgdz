import crypto from 'crypto'
import webp from 'node-webpmux'

// 👇 Esta es la misma función del Kirito que sí pone el nombre abajo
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

  // Solo sticker, como en el código de Kirito
  if (!/webp/.test(mime)) {
    return conn.sendMessage(chatId, { text: `*🪪 Responde a un Sticker.*\n\nEjemplo: .wm hrz` }, { quoted: m })
  }

  try {
    let buffer = await q.download()
    if (!buffer) return conn.sendMessage(chatId, { text: `> ✖️ Error al descargar el sticker.` }, { quoted: m })

    // 👇 Aquí estaba el bug: ahora sí mandamos pack Y autor
    // Puedes usar: .wm hrz | Angel Bot
    // O solo: .wm hrz
    let raw = (text || args?.join(" ") || "").replace(/^\.?wm\s*/i, "").trim()
    let packname = raw.includes('|') ? raw.split('|')[0].trim() : (raw || "hrz")
    let author = raw.includes('|') ? raw.split('|')[1].trim() : (m.pushName || "Angel Bot • Michelle")

    // 👇 Aquí le pasamos los 2, no solo el pack
    let exifSticker = await addExif(buffer, packname, author)

    await conn.sendMessage(chatId, {
      sticker: exifSticker,
      contextInfo: { forwardingScore: 1, isForwarded: true }
    }, { quoted: m })

    await conn.sendMessage(chatId, { text: `✅ WM listo: *${packname}*\nDale clic al sticker nuevo que acabo de mandar` }, { quoted: m })

  } catch (e) {
    console.log("WM ERROR:", e)
    await conn.sendMessage(chatId, { text: `> ✖️ Error al procesar el sticker.` }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar', 'take', 'stickerwm']
export default handler