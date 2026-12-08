import crypto from 'crypto'

let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid

  // 👇 Así es como tu bot detecta el citado, como en tus otros comandos
  let q = m.quoted || m
  let isSticker = q.mtype === 'stickerMessage' || q.msg?.mimetype === 'image/webp' || q.mimetype === 'image/webp'

  if (!isSticker) {
    return conn.sendMessage(chatId, { text: `*🪪 Responde a un Sticker.*\n\nEjemplo: .wm hrz` }, { quoted: m })
  }

  try {
    // 👇 Import adentro, para que no tumbe todo el archivo si falla
    let webpMod = await import('node-webpmux').catch(() => null)
    let webp = webpMod?.default || webpMod
    if (!webp) return conn.sendMessage(chatId, { text: `❌ Falta node-webpmux en el host` }, { quoted: m })

    let buffer = await q.download()
    if (!buffer) return conn.sendMessage(chatId, { text: `> ✖️ Error al descargar el sticker.` }, { quoted: m })

    let raw = (text || args?.join(" ") || "").replace(/^\.?wm\s*/i, "").trim()
    // .wm hrz  o  .wm hrz | Angel Bot
    let packname = raw.includes('|') ? raw.split('|')[0].trim() : (raw || "hrz")
    let author = raw.includes('|') ? raw.split('|')[1].trim() : (m.pushName || "Angel Bot • Michelle")

    // 👇 Misma función del Kirito, ya con pack y author
    const img = new webp.Image()
    const json = {
      "sticker-pack-id": crypto.randomBytes(32).toString("hex"),
      "sticker-pack-name": packname,
      "sticker-pack-publisher": author,
      emojis: ["🔥"]
    }
    const exifAttr = Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00])
    const jsonBuffer = Buffer.from(JSON.stringify(json), "utf8")
    const exif = Buffer.concat([exifAttr, jsonBuffer])
    exif.writeUIntLE(jsonBuffer.length, 14, 4)
    await img.load(buffer)
    img.exif = exif
    let exifSticker = await img.save(null)

    await conn.sendMessage(chatId, { sticker: exifSticker }, { quoted: m })
    await conn.sendMessage(chatId, { text: `✅ WM listo: *${packname}*` }, { quoted: m })

  } catch (e) {
    console.log("WM ERROR:", e)
    await conn.sendMessage(chatId, { text: `> ✖️ Error al procesar el sticker: ${e.message}` }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar']
export default handler