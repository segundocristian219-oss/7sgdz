const BOT_NAME = "Angel Bot • Michelle"

let Sticker = null
let sharp = null
try { Sticker = (await import('wa-sticker-formatter')).Sticker } catch {}
try { sharp = (await import('sharp')).default } catch {}

let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m
  if (!q || q.mtype !== 'stickerMessage') {
    return conn.sendMessage(chatId, { text: `⚠️ *Responde a un Sticker*` }, { quoted: m })
  }
  try {
    let raw = (text || args?.join(" ") || m.text || m.body || "").replace(/^\.?wm\s*/i, "").replace(/^\.?robar\s*/i, "").trim()
    let packname = raw || "hrz"
    console.log("WM PACKNAME FINAL:", packname)

    let media = await q.download()

    // 👇 Cambiamos 1 pixel para que WhatsApp lo vea como sticker NUEVO y sí tome el nombre nuevo
    let changed = media
    if (sharp) {
      try {
        changed = await sharp(media)
          .resize(511, 511, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .webp({ quality: 90 })
          .toBuffer()
        console.log("WM imagen modificada para que sea nueva")
      } catch (e) { console.log("WM sharp falló:", e.message) }
    }

    let buffer = changed
    if (Sticker) {
      let sticker = new Sticker(changed, {
        pack: packname,
        author: BOT_NAME,
        type: 'full',
        quality: 90
      })
      buffer = await sticker.toBuffer()
    }

    await conn.sendMessage(chatId, { sticker: buffer }, { quoted: m })
    await conn.sendMessage(chatId, { text: `✅ Listo, pack cambiado a: *${packname}*\n\nAhora borra el sticker viejo de tus favoritos y guarda este nuevo. Deja presionado este sticker nuevo -> Ver pack, ahí sí debe salir *${packname}*` }, { quoted: m })

  } catch (e) {
    console.log("WM ERROR:", e)
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}` }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar', 'robarsticker']
export default handler