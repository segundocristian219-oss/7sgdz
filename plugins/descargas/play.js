import axios from "axios"
import yts from "yt-search"

const handler = async (msg, { conn, args }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()
  if (!query) return conn.sendMessage(chatId, { text: "Usa: .play bad bunny o .play link de youtube" }, { quoted: msg })

  try {
    await conn.sendMessage(chatId, { text: "🔍 Buscando..." }, { quoted: msg })

    let v = null

    // 1. SI ES LINK DE YOUTUBE, NO LO BUSQUES, ÚSALO DIRECTO
    const esLink = query.includes("youtube.com") || query.includes("youtu.be")
    if (esLink) {
      // Sacamos el ID del video del link
      const idMatch = query.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/)
      const videoId = idMatch ? idMatch[1] : null
      if (!videoId) return conn.sendMessage(chatId, { text: "Link inválido, mándalo completo" }, { quoted: msg })

      // Buscamos por ID, no por texto
      const res = await yts({ videoId })
      v = { title: res.title, url: `https://youtube.com/watch?v=${videoId}`, thumbnail: res.thumbnail, author: { name: res.author?.name || "Desconocido" }, timestamp: res.timestamp || "?" }
      if (!v.title) v.title = "Video de YouTube"
    } else {
      // 2. SI ES NOMBRE, SÍ LO BUSCAMOS NORMAL
      const s = await yts(query)
      v = s.videos[0]
    }

    if (!v) return conn.sendMessage(chatId, { text: "No encontré nada" }, { quoted: msg })

    await conn.sendMessage(chatId, { text: `Encontré: ${v.title}\nIntentando bajar...` }, { quoted: msg })

    let buffer = null
    const apis = [
      `https://api.davidcyriltech.my.id/download/ytmp3?url=${encodeURIComponent(v.url)}`,
      `https://api.vreden.my.id/api/ytmp3?url=${encodeURIComponent(v.url)}`,
      `https://api.zenkey.my.id/api/download/ytmp3?url=${encodeURIComponent(v.url)}`,
      `https://api.siputzx.my.id/api/d/ytmp3?url=${encodeURIComponent(v.url)}`,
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

    if (!buffer) return conn.sendMessage(chatId, { text: "❌ Las APIs fallaron, intenta con el nombre en vez del link" }, { quoted: msg })

    await conn.sendMessage(chatId, { audio: buffer, mimetype: "audio/mpeg", fileName: `${v.title.slice(0,50)}.mp3` }, { quoted: msg })

  } catch (e) {
    await conn.sendMessage(chatId, { text: "❌ Error real: " + e.message }, { quoted: msg })
  }
}

handler.command = ["play"]
handler.help = ["play"]
handler.tags = ["descargas"]
export default handler