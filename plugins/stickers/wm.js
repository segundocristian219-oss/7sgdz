import crypto from 'crypto'

const BOT_NAME = "Angel Bot • Michelle"

let webp = null
try {
  webp = (await import('node-webpmux')).default
  console.log("WM webpmux cargado OK")
} catch (e) {
  console.log("WM webpmux NO instalado:", e.message)
}

async function addExif(stickerBuffer, packname = '') {
  if (!webp) {
    console.log("WM sin webpmux, mando sin nombre")
    return stickerBuffer
  }
  const img = new webp.Image()
  await img.load(stickerBuffer)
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
  return await img.save(null, { lossless: true, quality: 100 })
}

let handler = async (m, { conn, args }) => {
  const chatId = m.chat || m.key?.remoteJid
  let q = m.quoted || m
  if (!q || q.mtype !== 'stickerMessage') {
    return conn.sendMessage(chatId, { text: `⚠️ *Responde a un Sticker*` }, { quoted: m })
  }
  try {
    let fullText = m.text || m.body || ""
    let packname = fullText.replace(/^\.?(wm|robar)\s*/i, "").trim() || (args?.join(" ") || "").trim() || "hrz"
    console.log("WM PACKNAME:", packname)

    let media = await q.download()
    let buffer = await addExif(media, packname)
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