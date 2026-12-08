import crypto from 'crypto'

function addExifPure(webpBuffer, packname, author) {
  // Exif que hace que abajo salga "hrz" como en Kirito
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

  // Construimos el chunk EXIF para el WEBP sin librería
  const exifChunk = Buffer.concat([
    Buffer.from("EXIF", "ascii"),
    Buffer.alloc(4),
    exif
  ])
  exifChunk.writeUInt32LE(exif.length, 4)
  // Si es impar, se agrega 1 byte de padding
  let exifChunkFinal = exifChunk
  if (exif.length % 2 === 1) exifChunkFinal = Buffer.concat([exifChunk, Buffer.from([0])])

  // WEBP = RIFF (12 bytes) + chunks
  // Insertamos el EXIF después del header RIFF/WEBP
  const riff = webpBuffer.subarray(0, 12)
  const rest = webpBuffer.subarray(12)
  const newWebp = Buffer.concat([riff, exifChunkFinal, rest])
  // Actualizamos el tamaño RIFF (total - 8)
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
    if (!buffer) return conn.sendMessage(chatId, { text: `> ✖️ Error al descargar el sticker.` }, { quoted: m })

    let raw = (text || args?.join(" ") || "").replace(/^\.?wm\s*/i, "").trim()
    let packname = raw.includes('|') ? raw.split('|')[0].trim() : (raw || "hrz")
    let author = raw.includes('|') ? raw.split('|')[1].trim() : (m.pushName || "Angel Bot • Michelle")

    let exifSticker = addExifPure(buffer, packname, author)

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