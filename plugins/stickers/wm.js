let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m
  let isSticker = q.mtype === 'stickerMessage' || q.msg?.mimetype === 'image/webp'
  if (!isSticker) return conn.sendMessage(chatId, { text: `*🪪 Responde a un Sticker.*\nEjemplo: .wm hrz` }, { quoted: m })
  try {
    let mod = await import('wa-sticker-formatter')
    let Sticker = mod.Sticker || mod.default?.Sticker || mod.default
    let buffer = await q.download()

    let raw = (text || args?.join(" ") || "").replace(/^\.?wm\s*/i, "").trim()
    let packname = raw.includes('|') ? raw.split('|')[0].trim() : (raw || "hrz")
    let author = raw.includes('|') ? raw.split('|')[1].trim() : (m.pushName || "Angel Bot")

    let st = new Sticker(buffer, { pack: packname, author: author, type: 'full', quality: 90 })
    let out = await st.toBuffer()
    await conn.sendMessage(chatId, { sticker: out }, { quoted: m })
    await conn.sendMessage(chatId, { text: `✅ WM listo: *${packname}*` }, { quoted: m })
  } catch (e) {
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}` }, { quoted: m })
  }
}
handler.help = ['wm']
handler.tags = ['sticker']
handler.command = ['wm', 'robar']
export default handler