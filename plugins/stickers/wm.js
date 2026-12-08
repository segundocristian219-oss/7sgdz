import crypto from 'crypto'

function addExif(webpBuffer, packname, author) {
  try {
    const json = {
      "sticker-pack-id": crypto.randomBytes(32).toString("hex"),
      "sticker-pack-name": packname,
      "sticker-pack-publisher": author,
      emojis: ["🔥"]
    }
    const jsonBuffer = Buffer.from(JSON.stringify(json), "utf8")
    const exifAttr = Buffer.from([0x49,0x49,0x2a,0x00,0x08,0x00,0x00,0x00,0x01,0x00,0x41,0x57,0x07,0x00,0x00,0x00,0x00,0x00,0x16,0x00,0x00,0x00])
    const exif = Buffer.concat([exifAttr, jsonBuffer])
    exif.writeUIntLE(jsonBuffer.length, 14, 4)

    let exifChunk = Buffer.concat([Buffer.from("EXIF","ascii"), Buffer.alloc(4), exif])
    exifChunk.writeUInt32LE(exif.length, 4)
    if (exif.length % 2 === 1) exifChunk = Buffer.concat([exifChunk, Buffer.from([0])])

    let buf = Buffer.from(webpBuffer)
    // Si tiene VP8X, prendemos flag y metemos EXIF después
    if (buf.toString("ascii", 12, 16) === "VP8X") {
      buf[20] = buf[20] | 0x08
      let vp8xSize = buf.readUInt32LE(16)
      let vp8xTotal = 8 + vp8xSize + (vp8xSize % 2)
      let head = buf.subarray(0, 12 + vp8xTotal)
      let rest = buf.subarray(12 + vp8xTotal)
      if (rest.toString("ascii", 0, 4) === "EXIF") {
        let oldSize = rest.readUInt32LE(4)
        rest = rest.subarray(8 + oldSize + (oldSize % 2))
      }
      let out = Buffer.concat([head, exifChunk, rest])
      out.writeUInt32LE(out.length - 8, 4)
      return out
    }
    // Si no tiene VP8X, lo metemos después del header
    let out = Buffer.concat([buf.subarray(0,12), exifChunk, buf.subarray(12)])
    out.writeUInt32LE(out.length - 8, 4)
    return out
  } catch { return webpBuffer }
}

let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m
  // Acepta sticker Y foto, en tu captura le estás respondiendo a una foto, no a un sticker
  let isSticker = q.mtype === 'stickerMessage' || q.msg?.mimetype === 'image/webp'
  let isImage = q.mtype === 'imageMessage' || q.msg?.mimetype?.startsWith('image/')
  if (!isSticker && !isImage) return conn.sendMessage(chatId, { text: `*🪪 Responde a un Sticker o Foto.*\nEjemplo: .wm hrz` }, { quoted: m })

  try {
    let buffer = await q.download()
    let raw = (text || args?.join(" ") || "").replace(/^\.?wm\s*/i, "").trim()
    let packname = raw.includes('|') ? raw.split('|')[0].trim() : (raw || "hrz")
    let author = raw.includes('|') ? raw.split('|')[1].trim() : (m.pushName || "Angel Bot")

    let out = buffer
    // Solo le ponemos EXIF si ya es webp (sticker). Si es foto jpg, Baileys la convierte sola a sticker.
    if (isSticker) out = addExif(buffer, packname, author)

    // Si es foto, la mandamos como sticker y Baileys la convierte. El nombre va en el EXIF solo si es sticker.
    // Por eso para que salga el nombre, hazle primero .s y luego .wm al sticker
    await conn.sendMessage(chatId, { sticker: out }, { quoted: m })
    await conn.sendMessage(chatId, { text: `✅ WM listo: *${packname}*\nSi le respondiste a una foto, primero hazle .s y luego .wm al sticker` }, { quoted: m })
  } catch (e) {
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}` }, { quoted: m })
  }
}
handler.help = ['wm']
handler.tags = ['sticker']
handler.command = ['wm', 'robar']
export default handler