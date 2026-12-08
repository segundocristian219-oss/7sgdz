import crypto from 'crypto'

function addExifPure(webpBuffer, packname, author) {
  const json = {
    "sticker-pack-id": crypto.randomBytes(32).toString("hex"),
    "sticker-pack-name": packname,
    "sticker-pack-publisher": author,
    emojis: ["🔥"]
  }
  const jsonBuffer = Buffer.from(JSON.stringify(json), "utf8")
  const exifAttr = Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00])
  const exif = Buffer.concat([exifAttr, jsonBuffer])
  exif.writeUIntLE(jsonBuffer.length, 14, 4)

  // Chunk EXIF
  let exifChunk = Buffer.concat([Buffer.from("EXIF", "ascii"), Buffer.alloc(4), exif])
  exifChunk.writeUInt32LE(exif.length, 4)
  if (exif.length % 2 === 1) exifChunk = Buffer.concat([exifChunk, Buffer.from([0])])

  // Copiamos el buffer para no romper el original
  let buf = Buffer.from(webpBuffer)

  // Si tiene VP8X, prendemos el flag de EXIF (byte 20, bit 3) y metemos EXIF después de VP8X
  if (buf.toString("ascii", 12, 16) === "VP8X") {
    // VP8X: 8 bytes header + 10 bytes data. Flag EXIF está en el byte 20
    buf[20] = buf[20] | 0x08 // <- Prende EXIF
    let vp8xSize = buf.readUInt32LE(16)
    let vp8xTotal = 8 + vp8xSize + (vp8xSize % 2) // header + data + padding
    let head = buf.subarray(0, 12 + vp8xTotal)
    let rest = buf.subarray(12 + vp8xTotal)
    // Si ya tenía un EXIF viejo, lo quitamos
    if (rest.toString("ascii", 0, 4) === "EXIF") {
      let oldSize = rest.readUInt32LE(4)
      let oldTotal = 8 + oldSize + (oldSize % 2)
      rest = rest.subarray(oldTotal)
    }
    let newWebp = Buffer.concat([head, exifChunk, rest])
    newWebp.writeUInt32LE(newWebp.length - 8, 4)
    return newWebp
  }

  // Si no tiene VP8X, lo metemos después del RIFF como antes
  const riff = buf.subarray(0, 12)
  const rest = buf.subarray(12)
  let newWebp = Buffer.concat([riff, exifChunk, rest])
  newWebp.writeUInt32LE(newWebp.length - 8, 4)
  return newWebp
}

let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m
  let isSticker = q.mtype === 'stickerMessage' || q.msg?.mimetype === 'image/webp' || q.mimetype === 'image/webp'
  if (!isSticker) {
    return conn.sendMessage(chatId, { text: `*🪪 Responde a un Sticker.*\n\nEjemplo: .wm hrz` }, { quoted: m })
  }
  try {
    let buffer = await q.download()
    if (!buffer) return conn.sendMessage(chatId, { text: `> ✖️ Error al descargar.` }, { quoted: m })

    let raw = (text || args?.join(" ") || "").replace(/^\.?wm\s*/i, "").trim()
    let packname = raw.includes('|') ? raw.split('|')[0].trim() : (raw || "hrz")
    let author = raw.includes('|') ? raw.split('|')[1].trim() : (m.pushName || "Angel Bot • Michelle")

    let exifSticker = addExifPure(buffer, packname, author)

    // Mandamos el sticker primero
    await conn.sendMessage(chatId, { sticker: exifSticker }, { quoted: m })
    await conn.sendMessage(chatId, { text: `✅ WM listo: *${packname}*` }, { quoted: m })
  } catch (e) {
    console.log("WM ERROR:", e)
    await conn.sendMessage(chatId, { text: `> ✖️ Error: ${e.message}` }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar']
export default handler