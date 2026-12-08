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

    // Cobalt - gratis, sin key
    const cob = await axios.post("https://api.cobalt.tools/api/json", {
      url: v.url,
      downloadMode: "audio",
      filenameStyle: "pretty",
      audioFormat: "mp3"
    }, {
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      timeout: 30000
    })

    console.log("Cobalt respondió:", JSON.stringify(cob.data).slice(0, 400))

    const audioUrl = cob.data?.url
    if (!audioUrl) throw new Error("Cobalt no devolvió link: " + JSON.stringify(cob.data).slice(0, 200))

    const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 90000 })
    await conn.sendMessage(chatId, { audio: Buffer.from(dl.data), mimetype: "audio/mpeg", fileName: `${v.title.slice(0,50)}.mp3` }, { quoted: msg })

  } catch (e) {
    await conn.sendMessage(chatId, { text: "❌ Error real: " + e.message }, { quoted: msg })
  }
}

handler.command = ["play"]
handler.help = ["play"]
handler.tags = ["descargas"]
export default handler