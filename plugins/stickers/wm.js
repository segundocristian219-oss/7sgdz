import crypto from 'crypto'

const BOT_NAME = "Angel Bot • Michelle"

let webp = null
try {
  webp = (await import('node-webpmux')).default
  console.log("WM webpmux cargado OK")
} catch (e) {
  console.log("WM webpmux NO instalado:", e.message)
}

let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m
  if (!q || q.mtype !== 'stickerMessage') {
    return conn.sendMessage(chatId, { text: `⚠️ *Responde a un Sticker*` }, { quoted: m })
  }
  try {
    // Agarramos el nombre de las 3 formas posibles
    let raw = (text || args?.join(" ") || m.text || m.body || "").replace(/^\.?wm\s*/i, "").replace(/^\.?robar\s*/i, "").trim()
    let packname = raw || "hrz"
    console.log("WM PACKNAME FINAL:", JSON.stringify(packname))

    let media = await q.download()
    console.log("WM tamaño original:", media.length)

    let buffer = media
    if (webp) {
      const img = new webp.Image()
      await img.load(media)
      // Borramos el exif viejo para que no se quede el nombre viejo
      img.exif = null
      const json = {
        'sticker-pack-id': crypto.randomBytes(32).toString('hex'),
        'sticker-pack-name': packname,
        'sticker-pack-publisher': BOT_NAME,
        emojis: ['🔥']
      }
      const jsonBuf = Buffer.from(JSON.stringify(json), 'utf8')
      const exif = Buffer.concat([
        Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]),
        jsonBuf
      ])
      exif.writeUIntLE(jsonBuf.length, 14, 4)
      img.exif = exif
      buffer = await img.save(null, { lossless: true, quality: 100 })
      console.log("WM exif aplicado, nuevo tamaño:", buffer.length)
    } else {
      console.log("WM sin webpmux, mando sin nombre")
    }

    await conn.sendMessage(chatId, { sticker: buffer }, { quoted: m })
  } catch (e) {
    console.log("WM ERROR:", e)
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}` }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar', 'robarsticker']
export default handler