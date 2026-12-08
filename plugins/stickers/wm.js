let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m
  let isSticker = q.mtype === 'stickerMessage' || q.msg?.mimetype === 'image/webp' || q.mimetype === 'image/webp'

  if (!isSticker) {
    return conn.sendMessage(chatId, { text: `*🪪 Responde a un Sticker.*\n\nEjemplo: .wm hrz` }, { quoted: m })
  }

  try {
    // 👇 Esta es la librería que SÍ tienes instalada en tu package.json
    let mod = await import('wa-sticker-formatter').catch(e => { console.log("FORMATTER ERROR:", e.message); return null })
    let Sticker = mod?.Sticker || mod?.default?.Sticker || mod?.default
    if (!Sticker || typeof Sticker !== 'function') {
      return conn.sendMessage(chatId, { text: `❌ Formatter no cargó. Tipo: ${typeof Sticker}\nMod keys: ${mod ? Object.keys(mod).join(',') : 'null'}` }, { quoted: m })
    }

    let buffer = await q.download()
    if (!buffer) return conn.sendMessage(chatId, { text: `> ✖️ Error al descargar el sticker.` }, { quoted: m })

    let raw = (text || args?.join(" ") || "").replace(/^\.?wm\s*/i, "").trim()
    let packname = raw.includes('|') ? raw.split('|')[0].trim() : (raw || "hrz")
    let author = raw.includes('|') ? raw.split('|')[1].trim() : (m.pushName || "Angel Bot • Michelle")

    // 👇 Igual que el Kirito, pero con formatter
    let st = new Sticker(buffer, {
      pack: packname, // <- Este es el "hrz" que sale abajo
      author: author,
      type: 'full',
      categories: ['🔥'],
      quality: 90
    })
    let exifSticker = await st.toBuffer()

    await conn.sendMessage(chatId, { sticker: exifSticker }, { quoted: m })
    await conn.sendMessage(chatId, { text: `✅ WM listo: *${packname}*` }, { quoted: m })

  } catch (e) {
    console.log("WM ERROR:", e)
    await conn.sendMessage(chatId, { text: `> ✖️ Error: ${e.message}` }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar']
export default handler