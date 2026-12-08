import crypto from 'crypto'

const BOT_NAME = "Angel Bot • Michelle"

let webp = null
let sharp = null
try { webp = (await import('node-webpmux')).default } catch {}
try { sharp = (await import('sharp')).default } catch {}

let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m
  if (!q || q.mtype !== 'stickerMessage') {
    return conn.sendMessage(chatId, { text: `⚠️ *Responde a un Sticker*\nEjemplo: .wm hrz` }, { quoted: m })
  }
  try {
    let raw = (text || args?.join(" ") || m.text || m.body || "").replace(/^\.?wm\s*/i, "").replace(/^\.?robar\s*/i, "").trim()
    let packname = raw || "hrz"
    console.log("WM NOMBRE:", packname)

    let media = await q.download()

    // 1. Dibujamos el nombre abajo en la imagen, como en tu foto de "danisita"
    let withText = media
    if (sharp) {
      let base = await sharp(media).resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()
      // Texto abajo, centrado, blanco, como en tu muestra
      let svg = `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
        <text x="256" y="500" font-family="Arial, sans-serif" font-size="42" font-weight="bold" fill="white" stroke="black" stroke-width="4" text-anchor="middle">${packname}</text>
      </svg>`
      withText = await sharp(base).composite([{ input: Buffer.from(svg), top: 0, left: 0 }]).webp({ quality: 90 }).toBuffer()
    }

    // 2. Le ponemos el pack para que también salga en Ver pack
    let buffer = withText
    if (webp) {
      const img = new webp.Image()
      await img.load(withText)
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
      buffer = await img.save(null, { lossless: true })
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