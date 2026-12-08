import axios from "axios"
import yts from "yt-search"

const handler = async (msg, { conn, args }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()

  // Esto es lo primero, si no te llega esto, el bot NO está leyendo el archivo
  await conn.sendMessage(chatId, { text: "✅ YA TE LEO, BUSCANDO: " + query }, { quoted: msg })

  if (!query) return

  try {
    const s = await yts(query)
    const v = s.videos[0]
    if (!v) return conn.sendMessage(chatId, { text: "No encontré nada" }, { quoted: msg })

    await conn.sendMessage(chatId, { text: `Encontré: ${v.title}\nIntentando bajar...` }, { quoted: msg })

    let buffer = null
    const apis = [
      `https://api.davidcyriltech.my.id/download/ytmp3?url=${encodeURIComponent(v.url)}`,
      `https://api.vreden.my.id/api/ytmp3?url=${encodeURIComponent(v.url)}`,
      `https://api.zenkey.my.id/api/download/ytmp3?url=${encodeURIComponent(v.url)}`,
    ]

    for (const api of apis) {
      try {
        const res = await axios.get(api, { timeout: 20000 })
        const d = res.data
        const audioUrl = d?.result?.url || d?.result?.download?.url || d?.result?.dl || d?.download?.url || d?.url || d?.data?.download || d?.data?.url
        if (!audioUrl) continue
        const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 90000 })
        if (dl.data?.byteLength > 1000) { buffer = Buffer.from(dl.data); break }
      } catch (e) { console.log("API falló, sigo:", e.message); continue }
    }

    if (!buffer) return conn.sendMessage(chatId, { text: "❌ Las 3 APIs fallaron, intenta en 1 min" }, { quoted: msg })

    await conn.sendMessage(chatId, { audio: buffer, mimetype: "audio/mpeg", fileName: `${v.title.slice(0,50)}.mp3` }, { quoted: msg })

  } catch (e) {
    await conn.sendMessage(chatId, { text: "❌ Error real: " + e.message }, { quoted: msg })
  }
}

handler.command = ["play"]
handler.help = ["play"]
handler.tags = ["descargas"]
export default handler