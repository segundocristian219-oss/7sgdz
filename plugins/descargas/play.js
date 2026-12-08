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

    await conn.sendMessage(chatId, { text: `Encontré: ${v.title}\nDescargando con Cobalt...` }, { quoted: msg })

    // Instancias de Cobalt que SÍ jalan - si una da 404, prueba la siguiente
    const instances = [
      "https://co.wuk.sh/api/json",
      "https://cobalt-api.kwiatekmiki.com/api/json",
      "https://api.cobalt.tools/api/json",
    ]

    let audioUrl = null
    let ultimoError = ""

    for (const api of instances) {
      try {
        console.log("[play] Probando Cobalt:", api)
        const res = await axios.post(api, {
          url: v.url,
          downloadMode: "audio",
          audioFormat: "mp3",
          filenameStyle: "pretty",
        }, {
          headers: { "Accept": "application/json", "Content-Type": "application/json" },
          timeout: 25000
        })
        console.log("[play] Cobalt respondió:", JSON.stringify(res.data).slice(0, 300))
        audioUrl = res.data?.url
        if (audioUrl) break
      } catch (e) {
        ultimoError = e.message
        console.log("[play] Cobalt falló:", api, e.message, "- sigo con la siguiente")
        continue
      }
    }

    if (!audioUrl) throw new Error("Cobalt 404 / falló en las 3 instancias: " + ultimoError)

    const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 90000, headers: { "User-Agent": "Mozilla/5.0" } })
    await conn.sendMessage(chatId, { audio: Buffer.from(dl.data), mimetype: "audio/mpeg", fileName: `${v.title.slice(0,50)}.mp3` }, { quoted: msg })

  } catch (e) {
    await conn.sendMessage(chatId, { text: "❌ Error real: " + e.message }, { quoted: msg })
  }
}

handler.command = ["play"]
handler.help = ["play"]
handler.tags = ["descargas"]
export default handler