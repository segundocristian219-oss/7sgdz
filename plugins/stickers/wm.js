const BOT_NAME = "Angel Bot • Michelle"

let Sticker = null
try {
  let mod = await import('wa-sticker-formatter')
  // La librería a veces viene como .Sticker, a veces como .default
  Sticker = mod.Sticker || mod.default || mod
  console.log("WM formatter cargado:", typeof Sticker)
} catch (e) {
  console.log("WM formatter NO instalado:", e.message)
}

let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m
  if (!q || q.mtype !== 'stickerMessage') {
    return conn.sendMessage(chatId, { text: `⚠️ *Responde a un Sticker*\n\nEjemplo: .wm hrz` }, { quoted: m })
  }
  try {
    let raw = (text || args?.join(" ") || m.text || m.body || "").replace(/^\.?wm\s*/i, "").replace(/^\.?robar\s*/i, "").trim()
    let packname = raw || "hrz"
    console.log("WM PACKNAME:", packname)

    let media = await q.download()

    let buffer = media
    if (Sticker && typeof Sticker === 'function') {
      let sticker = new Sticker(media, {
        pack: packname,      // <- Este es el que sale abajo como "danisita" en tu foto
        author: BOT_NAME,
        type: 'full',
        quality: 90
      })
      buffer = await sticker.toBuffer()
      console.log("WM con formatter OK")
    } else {
      console.log("WM sin formatter, mando sin nombre")
    }

    await conn.sendMessage(chatId, { sticker: buffer }, { quoted: m })
    await conn.sendMessage(chatId, { text: `✅ Listo, dale clic a ese sticker nuevo y abajo te debe salir: *${packname}*` }, { quoted: m })

  } catch (e) {
    console.log("WM ERROR:", e)
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}` }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar', 'robarsticker']
export default handler