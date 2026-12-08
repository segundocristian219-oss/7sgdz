const BOT_NAME = "Angel Bot • Michelle"

let Sticker = null
try {
  Sticker = (await import('wa-sticker-formatter')).Sticker
  console.log("WM formatter cargado OK")
} catch (e) {
  console.log("WM formatter NO instalado:", e.message)
}

let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m
  if (!q || q.mtype !== 'stickerMessage') {
    return conn.sendMessage(chatId, { text: `⚠️ *Responde a un Sticker*\n\n1. Deja presionado un sticker\n2. Dale Responder\n3. Escribe: .wm hrz` }, { quoted: m })
  }
  try {
    let raw = (text || args?.join(" ") || m.text || m.body || "").replace(/^\.?wm\s*/i, "").replace(/^\.?robar\s*/i, "").trim()
    let packname = raw || "hrz"
    console.log("WM PACKNAME FINAL:", packname)

    let media = await q.download()
    if (!media || !media.length) {
      return conn.sendMessage(chatId, { text: `❌ No pude bajar ese sticker.` }, { quoted: m })
    }

    let buffer = media
    if (Sticker) {
      // 👇 AQUÍ SÍ CAMBIA EL NOMBRE, con la librería oficial
      let sticker = new Sticker(media, {
        pack: packname,
        author: BOT_NAME,
        type: 'full',
        quality: 80
      })
      buffer = await sticker.toBuffer()
      console.log("WM con formatter, nuevo tamaño:", buffer.length)
    } else {
      console.log("WM sin formatter, mando sin nombre")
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