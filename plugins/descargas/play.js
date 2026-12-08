import axios from "axios"
import yts from "yt-search"

const handler = async (msg, { conn, args }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()
  if (!query) return conn.sendMessage(chatId, { text: "Usa: .play nombre" }, { quoted: msg })

  await conn.sendMessage(chatId, { text: "✅ YA TE LEO, BUSCANDO: " + query }, { quoted: msg })

  try {
    const s = await yts(query)
    const v = s.videos[0]
    if (!v) return conn.sendMessage(chatId, { text: "No encontré nada" }, { quoted: msg })

    await conn.sendMessage(chatId, { text: `Encontré: ${v.title}\nIntentando bajar...` }, { quoted: msg })

    let buffer = null
    let ultimoError = ""

    // 1. COBALT - la que más aguanta ahorita
    try {
      const res = await axios.post("https://api.cobalt.tools/api/json", {
        url: v.url,
        isAudioOnly: true,
        aFormat: "mp3",
        filenameStyle: "basic"
      }, {
        headers: { "Accept": "application/json", "Content-Type": "application/json" },
        timeout: 30000
      })
      const audioUrl = res.data?.url
      if (audioUrl) {
        const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 90000 })
        if (dl.data?.byteLength > 1000) buffer = Buffer.from(dl.data)
      }
    } catch (e) { ultimoError = e.message; console.log("Cobalt falló:", e.message) }

    // 2. APIS DE RESPALDO - 7 APIS DIFERENTES
    if (!buffer) {
      const apis = [
        `https://api.siputzx.my.id/api/d/ytmp3?url=${encodeURIComponent(v.url)}`,
        `https://api.ryzendesu.vip/api/downloader/ytmp3?url=${encodeURIComponent(v.url)}`,
        `https://api.botcahx.eu.org/api/dowloader/ytmp3?url=${encodeURIComponent(v.url)}