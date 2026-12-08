import crypto from 'crypto'

let handler = async (m, { conn, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m

  if (!q || q.mtype !== 'stickerMessage') {
    return conn.sendMessage(chatId, { text: `🪪 *Responde a un sticker*\n\nEjemplo:\n.wm hrz\n.wm hrz | Angel Bot` }, { quoted: m })
  }

  try {
    let buffer = await q.download()
    if (!buffer) return conn.sendMessage(chatId, { text: `✖️ No pude descargar el sticker` }, { quoted: m })

    let raw = (text || '').trim()
    let pack = 'hrz'
    let author = m.pushName || 'Angel Bot'

    if (raw.includes('|')) {
      let p = raw.split('|')
      pack = p[0].trim() || pack
      author = p[1].trim() || author
    } else if (raw) {
      pack = raw
    }

    let out = buffer

    // Intentamos poner exif, si no está la librería igual mandamos el sticker
    try {
      let webp = (await import('node-webpmux')).default
      const img = new webp.Image()
      const json = {
        'sticker-pack-id': crypto.randomBytes(32).toString('hex'),
        'sticker-pack-name': pack,
        'sticker-pack-publisher': author,
        emojis: ['🔥']
      }
      const jsonBuf = Buffer.from(JSON.stringify(json), 'utf8')
      const exifAttr = Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00])
      const exif = Buffer.concat([exifAttr, jsonBuf])
      exif.writeUIntLE(jsonBuf.length, 14, 4)
      await img.load(buffer)
      img.exif = exif
      out = await img.save(null)
    } catch (e) {
      console.log('WM sin webpmux, mando sin pack:', e.message)
    }

    await conn.sendMessage(chatId, { sticker: out }, { quoted: m })

  } catch (e) {
    console.log('WM ERROR:', e)
    await conn.sendMessage(chatId, { text: `✖️ Error: ${e.message}` }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar', 'take']
export default handler