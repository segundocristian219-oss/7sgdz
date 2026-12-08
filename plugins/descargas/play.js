import axios from "axios"
import yts from "yt-search"

const handler = async (msg, { conn, args, usedPrefix }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()
  if (!query) return conn.sendMessage(chatId, { text: "Escribe el nombre: .play bad bunny" }, { quoted: msg })

  try {
    await conn.sendMessage(chatId, { text: "🔍 Buscando..." }, { quoted: msg })
    const s = await yts(query)
    const v = s.videos[0]
    if (!v) return conn.sendMessage(chatId, { text: "No encontré nada" }, { quoted: msg })

    await conn.sendMessage(chatId, { text: `Encontré: ${v.title}\nAhora intento bajarlo...` }, { quoted: msg })

    // API que está jalando ahorita en diciembre
    const apiUrl = `https://api.agatz.xyz/api/ytmp3?url=${encodeURIComponent(v.url)}`
    const res = await axios.get(apiUrl, { timeout: 25000 })
    console.log("RESPUESTA API:", JSON.stringify(res.data).slice(0, 500))

    const audioUrl = res.data?.data?.download || res.data?.result?.url || res.data?.url || res.data?.data?.url
    if (!audioUrl) {
      return conn.sendMessage(chatId, { text: `❌ La API respondió pero sin link. Esto me mandó:\n${JSON.stringify(res.data).slice(0, 500)}` }, { quoted: msg })
    }

    const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 60000 })
    await conn.sendMessage(chatId, { audio: Buffer.from(dl.data), mimetype: "audio/mpeg", fileName: `${v.title.slice(0,50)}.mp3` }, { quoted: msg })

  } catch (e) {
    await conn.sendMessage(chatId, { text: `❌ Error real: ${e.message}\n\nMándale captura de esto a tu admin` }, { quoted: msg })
    console.log("ERROR PLAY:", e)
  }
}
handler.command = ["play"]
handler.help = ["play"]
handler.tags = ["descargas"]
export default handler