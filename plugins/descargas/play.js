import axios from "axios"
import yts from "yt-search"

const handler = async (msg, { conn, args }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()
  if (!query) return conn.sendMessage(chatId, { text: "Usa: .play nombre" }, { quoted: msg })

  try {
    await conn.sendMessage(chatId, { text: "🔍 Buscando..." }, { quoted: msg })
    const s = await yts(query)
    const v = s.videos[0]
    if (!v) return conn.sendMessage(chatId, { text: "No encontré nada" }, { quoted: msg })

    await conn.sendMessage(chatId, { text: `Encontré: ${v.title}\nDescargando...` }, { quoted: msg })

    let buffer = null

    // 1. COBALT - el que más jala ahorita, no necesita key
    try {
      const res = await axios.post("https://api.cobalt.tools/api/json", {
        url: v.url,
        downloadMode: "audio",
        audioFormat: "mp3",
        filenameStyle: "basic"
      }, { timeout: 30000, headers: { "Content-Type": "application/json", Accept: "application/json" } })
      const audioUrl = res.data?.url
      if (audioUrl) {
        const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 90000 })
        if (dl.data?.byteLength > 1000) buffer = Buffer.from(dl.data)
      }
    } catch (e) { console.log("Cobalt falló:", e.message) }

    // 2. APIS NUEVAS - ninguna es la de antes
    if (!buffer) {
      const apis = [
        `https://api.siputzx.my.id/api/d/ytmp3?url=${encodeURIComponent(v.url)}`,
        `https://api.ryzendesu.vip/api/downloader/ytmp3?url=${encodeURIComponent(v.url)}`,
        `https://api.nekorinn.my.id/downloader/ytmp3?url=${encodeURIComponent(v.url)}`,
        `https://api.botcahx.eu.org/api/dowloader/ytmp3?url=${encodeURIComponent(v.url)}`,
        `https://api.vreden.my.id/api/ytmp3?url=${encodeURIComponent(v.url)}`,
      ]
      for (const api of apis) {
        try {
          console.log("Probando:", api.split("?")[0])
          const res = await axios.get(api, { timeout: 20000, headers: { "User-Agent": "Mozilla/5.0" } })
          const d = res.data
          const audioUrl = d?.data?.url || d?.data?.download || d?.result?.url || d?.result?.download?.url || d?.result?.dl || d?.url || d?.download?.url
          if (!audioUrl || !audioUrl.startsWith("http")) continue
          const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 90000 })
          if (dl.data?.byteLength > 1000) { buffer = Buffer.from(dl.data); console.log("Jaló con:", api); break }
        } catch (e) { console.log("API falló:", e.message); continue }
      }
    }

    if (!buffer) return conn.sendMessage(chatId, { text: "❌ Todas las fuentes fallaron. Intenta con el link directo de YouTube, no con el nombre." }, { quoted: msg })

    await conn.sendMessage(chatId, { audio: buffer, mimetype: "audio/mpeg", fileName: `${v.title.slice(0,50)}.mp3` }, { quoted: msg })

  } catch (e) {
    await conn.sendMessage(chatId, { text: "❌ Error: " + e.message }, { quoted: msg })
  }
}
handler.command = ["play"]
handler.help = ["play"]
handler.tags = ["descargas"]
export default handler