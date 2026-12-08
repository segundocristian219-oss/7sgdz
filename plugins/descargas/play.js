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

    await conn.sendMessage(chatId, { text: `Encontré: ${v.title}\nIntentando bajar con Cobalt...` }, { quoted: msg })

    let buffer = null

    // 1. COBALT - la buena, no necesita key
    try {
      const cobalt = await axios.post("https://api.cobalt.tools/api/json",
        { url: v.url, downloadMode: "audio", filenameStyle: "pretty" },
        { headers: { "Content-Type": "application/json", "Accept": "application/json" }, timeout: 30000 }
      )
      const audioUrl = cobalt.data?.url
      if (audioUrl) {
        const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 90000 })
        if (dl.data?.byteLength > 1000) buffer = Buffer.from(dl.data)
      }
    } catch (e) { console.log("Cobalt falló:", e.message) }

    // 2. RESPALDO - solo si Cobalt falla
    if (!buffer) {
      const apis = [
        `https://api.siputzx.my.id/api/d/ytmp3?url=${encodeURIComponent(v.url)}`,
        `https://api.nekorinn.my.id/downloader/ytmp3?url=${encodeURIComponent(v.url)}`,
      ]
      for (const api of apis) {
        try {
          const res = await axios.get(api, { timeout: 20000 })
          const d = res.data
          const audioUrl = d?.result?.url || d?.data?.url || d?.url || d?.result?.download?.url
          if (!audioUrl) continue
          const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 90000 })
          if (dl.data?.byteLength > 1000) { buffer = Buffer.from(dl.data); break }
        } catch { continue }
      }
    }

    if (!buffer) {
      // 3. Si todo falla, al menos manda el link para que no se quede en visto
      return conn.sendMessage(chatId, {
        text: `❌ YouTube bloqueó la descarga desde este servidor.\n\nPero aquí está la canción:\n🎵 ${v.title}\n🔗 ${v.url}\n\nAbre el link y dale a descargar, en lo que cambio el bot a otro servidor.`
      }, { quoted: msg })
    }

    await conn.sendMessage(chatId, { audio: buffer, mimetype: "audio/mpeg", fileName: `${v.title.slice(0,50)}.mp3` }, { quoted: msg })

  } catch (e) {
    await conn.sendMessage(chatId, { text: "❌ Error real: " + e.message }, { quoted: msg })
  }
}

handler.command = ["play"]
handler.help = ["play"]
handler.tags = ["descargas"]
export default handler