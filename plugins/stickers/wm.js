import crypto from 'crypto'

const BOT_NAME = "Angel Bot • Michelle"

let webp = null
try {
  webp = (await import('node-webpmux')).default
  console.log("WM webpmux OK")
} catch (e) {
  console.log("WM webpmux NO:", e.message)
}

let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m
  if (!q || q.mtype !== 'stickerMessage') {
    return conn.sendMessage(chatId, { text: `⚠️ *Responde a un Sticker*\nEjemplo: .wm hrz` }, { quoted: m })
  }
  try {
    let raw = (text || args?.join(" ") || m.text || m.body || "").replace(/^\.?wm\s*/i, "").replace(/^\.?robar\s*/i, "").trim()
    let packname = raw || "hrz"
    console.log("WM PACKNAME:", packname)

    let media = await q.download()
    let buffer = media

    if (webp) {
      const img = new webp.Image()
      await img.load(media)

      // 👇 Esto es lo que hace que abajo salga el nombre como "danisita"
      const json = {
        'sticker-pack-id': crypto.randomBytes(32).toString('hex'),
        'sticker-pack-name': packname,
        'sticker-pack-publisher': BOT_NAME,
        'sticker-pack-publisher-email': '',
        'sticker-pack-publisher-website': '',
        'android-app-store-link': '',
        'ios-app-store-link': '',
        emojis: ['🔥']
      }
      const jsonBuf = Buffer.from(JSON.stringify(json), 'utf8')
      const exif = Buffer.concat([
        Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]),
        jsonBuf
      ])
      exif.writeUIntLE(jsonBuf.length, 14, 4)
      img.exif = exif
      buffer = await img.save(null, { lossless: true })
      console.log("WM exif puesto, pack:", packname)
    }

    await conn.sendMessage(chatId, { sticker: buffer }, { quoted: m })
    await conn.sendMessage(chatId, { text: `✅ Listo\n\nAhora haz esto para ver el nombre:\n1. Deja presionado ESTE sticker nuevo que te acabo de mandar\n2. Dale *Añadir a Favoritos*\n3. Vuelve a darle clic al sticker\n4. Abajo te debe salir: *${packname}*` }, { quoted: m })

  } catch (e) {
    console.log("WM ERROR:", e)
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}` }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar', 'robarsticker']
export default handler