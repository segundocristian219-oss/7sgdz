// wm.js - con wa-sticker-formatter, la que sí pone el nombre abajo
let Sticker = null
try {
  let mod = await import('wa-sticker-formatter')
  Sticker = mod.Sticker || mod.default?.Sticker || mod.default || null
  console.log("WM Formatter:", typeof Sticker)
} catch (e) {
  console.log("WM Formatter error:", e.message)
}

let handler = async (m, { conn, args, text }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m
  let isSticker = q.mtype === 'stickerMessage' || q.msg?.mimetype === 'image/webp'
  let isImage = q.mtype === 'imageMessage' || q.msg?.mimetype?.startsWith('image/')

  if (!isSticker && !isImage) {
    return conn.sendMessage(chatId, { text: `⚠️ *Responde a un Sticker*\nEjemplo: .wm hrz` }, { quoted: m })
  }

  try {
    let raw = (text || args?.join(" ") || "").replace(/^\.?wm\s*/i, "").trim()
    let packname = raw || "hrz"
    console.log("WM PACK:", packname)

    let media = await q.download()

    if (!Sticker) {
      return conn.sendMessage(chatId, { text: `❌ Falta instalar: wa-sticker-formatter\nPídele al dueño del host que corra:\nnpm install wa-sticker-formatter` }, { quoted: m })
    }

    // 👇 Esta es la que sí hace que abajo salga "hrz" como en tu video de Kirito
    let sticker = new Sticker(media, {
      pack: packname, // <- Este es el nombre que sale abajo
      author: "Angel Bot • Michelle",
      type: 'full', // full = no recorta
      categories: ['🔥'],
      quality: 90
    })

    let buffer = await sticker.toBuffer()

    await conn.sendMessage(chatId, { sticker: buffer }, { quoted: m })
    await conn.sendMessage(chatId, { text: `✅ WM listo: *${packname}*\nDale clic al sticker nuevo y abajo debe decir ${packname}` }, { quoted: m })

  } catch (e) {
    console.log("WM ERROR:", e)
    await conn.sendMessage(chatId, { text: `❌ Error WM: ${e.message}` }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar']
export default handler