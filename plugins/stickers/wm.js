import crypto from 'crypto'

const BOT_NAME = "Angel Bot • Michelle"

let webp = null
try {
  webp = (await import('node-webpmux')).default
} catch {}

async function addExif(stickerBuffer, packname = '') {
  if (!webp) return stickerBuffer
  try {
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
  } catch (e) {
    console.log("EXIF falló, mando sin exif:", e.message)
    return stickerBuffer
  }
}

let handler = async (m, { conn, args }) => {
  const chatId = m.chat || m.key?.remoteJid

  let ctx = m.message?.extendedTextMessage?.contextInfo
  let quotedMsg = ctx?.quotedMessage
  if (!quotedMsg) {
    return conn.sendMessage(chatId, { text: `⚠️ *Responde a un Sticker*\n\n1. Deja presionado un sticker\n2. Dale Responder\n3. Escribe: .wm hrz` }, { quoted: m })
  }

  let unwrap = (msg) => {
    let n = msg
    while (n?.viewOnceMessage?.message || n?.viewOnceMessageV2?.message || n?.ephemeralMessage?.message) {
      n = n.viewOnceMessage?.message || n.viewOnceMessageV2?.message || n.ephemeralMessage?.message
    }
    return n
  }
  let target = unwrap(quotedMsg)
  if (!target?.stickerMessage) {
    return conn.sendMessage(chatId, { text: `⚠️ Eso no es un sticker.` }, { quoted: m })
  }

  try { await conn.sendMessage(chatId, { react: { text: "⏳", key: m.key } }) } catch {}

  try {
    let packname = (args?.join(" ") || "").trim() || "hrz"
    let media = null

    // FORMA 1: La que sí jala en tu bot - con el mensaje completo
    try {
      let quotedObj = {
        key: {
          remoteJid: chatId,
          id: ctx.stanzaId,
          participant: ctx.participant || ctx.mentionedJid?.[0],
          fromMe: ctx.participant ? ctx.participant === conn.user?.id : false
        },
        message: quotedMsg
      }
      if (conn.downloadMediaMessage) {
        media = await conn.downloadMediaMessage(quotedObj)
        console.log("WM Forma 1 OK, tamaño:", media?.length)
      }
    } catch (e) {
      console.log("WM Forma 1 falló:", e.message)
    }

    // FORMA 2: Si la 1 falla, con downloadContentFromMessage directo
    if (!media || !media.length) {
      try {
        let stream = await conn.downloadContentFromMessage(target.stickerMessage, "sticker")
        let chunks = []
        for await (let chunk of stream) chunks.push(chunk)
        media = Buffer.concat(chunks)
        console.log("WM Forma 2 OK, tamaño:", media?.length)
      } catch (e) {
        console.log("WM Forma 2 falló:", e.message)
      }
    }

    // FORMA 3: Si las 2 fallan, con el mensaje original m
    if (!media || !media.length) {
      try {
        if (conn.downloadMediaMessage) {
          media = await conn.downloadMediaMessage(m)
        }
      } catch (e) {
        console.log("WM Forma 3 falló:", e.message)
      }
    }

    if (!media || !media.length) {
      return conn.sendMessage(chatId, { text: `❌ No pude bajar ese sticker.\n\nPrueba con un sticker que NO sea animado y que te lo haya mandado otra persona, no reenviado.` }, { quoted: m })
    }

    let buffer = await addExif(media, packname)
    await conn.sendMessage(chatId, { sticker: buffer }, { quoted: m })
    try { await conn.sendMessage(chatId, { react: { text: "✅", key: m.key } }) } catch {}

  } catch (e) {
    console.log("WM ERROR REAL:", e)
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}` }, { quoted: m })
  }
}

handler.help = ['wm <texto>']
handler.tags = ['sticker']
handler.command = ['wm', 'robar', 'robarsticker']
export default handler