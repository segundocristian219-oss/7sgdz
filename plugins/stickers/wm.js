const BOT_NAME = "Angel Bot • Michelle"

let Sticker = null
let sharp = null
try { Sticker = (await import('wa-sticker-formatter')).Sticker } catch {}
try { sharp = (await import('sharp')).default } catch {}

let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m
  if (!q || q.mtype !== 'stickerMessage') {
    return conn.sendMessage(chatId, { text: `⚠️ *Responde a un Sticker*\n\nEjemplo: .wm hrz` }, { quoted: m })
  }
  try {
    let raw = (text || args?.join(" ") || m.text || m.body || "").replace(/^\.?wm\s*/i, "").replace(/^\.?robar\s*/i, "").trim()
    let packname = raw || "hrz"
    console.log("WM TEXTO ABAJO:", packname)

    let media = await q.download()

    // 👇 Dibujamos el texto abajo en la imagen
    let withText = media
    if (sharp) {
      // Primero lo dejamos en 512x512
      let base = await sharp(media).resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()

      // Creamos el texto abajo, con fondo negro semi-transparente para que se lea
      let svg = `
      <svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="452" width="512" height="60" fill="black" fill-opacity="0.6" rx="15"/>
        <text x="256" y="493" font-family="Arial, sans-serif" font-size="38" font-weight="bold" fill="white" text-anchor="middle">${packname}</text>
      </svg>`

      withText = await sharp(base)
        .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
        .webp({ quality: 90 })
        .toBuffer()
    }

    let buffer = withText
    if (Sticker) {
      let sticker = new Sticker(withText, {
        pack: packname,
        author: BOT_NAME,
        type: 'full',
        quality: 90
      })
      buffer = await sticker.toBuffer()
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