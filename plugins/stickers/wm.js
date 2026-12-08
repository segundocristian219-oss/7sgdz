import crypto from 'crypto'

// Misma función de Kirito, pero sin node-webpmux, solo con Buffer
function addExif(webpBuffer, packname, author) {
  const json = {
    'sticker-pack-id': crypto.randomBytes(32).toString('hex'),
    'sticker-pack-name': packname,
    'sticker-pack-publisher': author,
    emojis: ['✨', '❀', '💫']
  }
  const jsonBuffer = Buffer.from(JSON.stringify(json), 'utf8')
  const exifAttr = Buffer.from([
    0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x16, 0x00, 0x00, 0x00
  ])
  const exif = Buffer.concat([exifAttr, jsonBuffer])
  exif.writeUIntLE(jsonBuffer.length, 14, 4)

  let exifChunk = Buffer.concat([Buffer.from('EXIF', 'ascii'), Buffer.alloc(4), exif])
  exifChunk.writeUInt32LE(exif.length, 4)
  if (exif.length % 2 === 1) exifChunk = Buffer.concat([exifChunk, Buffer.from([0])])

  let buf = Buffer.from(webpBuffer)
  // Si tiene VP8X, prendemos el flag de EXIF y lo metemos después
  if (buf.toString('ascii', 12, 16) === 'VP8X') {
    buf[20] = buf[20] | 0x08
    let s = buf.readUInt32LE(16)
    let total = 8 + s + (s % 2)
    let head = buf.subarray(0, 12 + total)
    let rest = buf.subarray(12 + total)
    if (rest.toString('ascii', 0, 4) === 'EXIF') {
      let os = rest.readUInt32LE(4)
      rest = rest.subarray(8 + os + (os % 2))
    }
    let out = Buffer.concat([head, exifChunk, rest])
    out.writeUInt32LE(out.length - 8, 4)
    return out
  }
  let out = Buffer.concat([buf.subarray(0, 12), exifChunk, buf.subarray(12)])
  out.writeUInt32LE(out.length - 8, 4)
  return out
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
    if (!media) return conn.sendMessage(chatId, { text: `✖️ No pude descargar el sticker.` }, { quoted: m })

    let buffer = addExif(media, packname, author)
    await conn.sendMessage(chatId, { sticker: buffer }, { quoted: m })
    await conn.sendMessage(chatId, { text: `✅ WM listo: *${packname}*` }, { quoted: m })
  } catch (e) {
    console.log('WM ERROR:', e)
    await conn.sendMessage(chatId, { text: `✖️ Error al procesar el sticker.` }, { quoted: m })
  }
}

handler.help = ['wm']
handler.tags = ['sticker']
handler.command = ['wm', 'take', 'robarsticker']
export default handler