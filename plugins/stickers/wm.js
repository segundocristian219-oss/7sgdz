const BOT_NAME = "Angel Bot • Michelle"

let Sticker = null
try { Sticker = (await import('wa-sticker-formatter')).Sticker } catch {}

let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m
  if (!q || q.mtype !== 'stickerMessage') {
    return conn.sendMessage(chatId, { text: `⚠️ *Responde a un Sticker*\n\nEjemplo: .wm danisita` }, { quoted: m })
  }
  try {
    let raw = (text || args?.join(" ") || m.text || m.body || "").replace(/^\.?wm\s*/i, "").replace(/^\.?robar\s*/i, "").trim()
    let packname = raw || "danisita"
    console.log("WM PACKNAME:", packname)

    let media = await q.download()

    // 👇 Esto es lo que hace que abajo salga el nombre como en tu foto
    let sticker = new Sticker(media, {
      pack: packname,      // <- Este es el que sale abajo: "danisita"
      author: BOT_NAME,    // <- Este sale en "Ver pack"
      type: 'full',
      quality: 90
    })
    let buffer = await sticker.toBuffer()

    await conn.sendMessage(chatId, { sticker: buffer }, { quoted: m })
    await conn.sendMessage(chatId, { text: `✅ Listo, ahora dale clic a ese sticker nuevo y abajo te debe salir: *${packname}*` }, { quoted: m })

  } catch (e) {
    console.log("WM ERROR:", e)
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}` }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar', 'robarsticker']
export default handler