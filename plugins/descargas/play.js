import axios from "axios"
import yts from "yt-search"

const handler = async (msg, { conn, args, usedPrefix, command }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()

  if (!query)
    return conn.sendMessage(chatId, {
      text: `✳️ Usa:\n${usedPrefix}${command} <nombre de canción>\nEj: ${usedPrefix}${command} no surprises`
    }, { quoted: msg })

  conn.sendMessage(chatId, { react: { text: "⏳", key: msg.key } }).catch(() => {})

  try {
    const search = await yts(query)
    const video = search?.videos?.[0]
    if (!video) throw "No se encontró ningún resultado"

    const title = video.title
    const author = video.author?.name || "Desconocido"
    const duration = video.timestamp || "Desconocida"
    const thumb = video.thumbnail || "https://i.ibb.co/3vhYnV0/default.jpg"
    const link = video.url

    conn.sendMessage(chatId, {
      image: { url: thumb },
      caption: `🎵 *Título:* ${title}\n👤 *Artista:* ${author}\n⏱️ *Duración:* ${duration}`.trim()
    }, { quoted: msg }).catch(() => {})

    // APIS BUENAS CON RESPALDO - sin key
    const apis = [
      // 1. DavidCyril - la que más jala ahorita
      `https://api.davidcyriltech.my.id/download/ytmp3?url=${encodeURIComponent(link)}`,
      // 2. Vreden - respaldo
      `https://api.vreden.my.id/api/ytmp3?url=${encodeURIComponent(link)}`,
      // 3. ZenKey - respaldo 2
      `https://api.zenkey.my.id/api/download/ytmp3?url=${encodeURIComponent(link)}`
    ]

    let audioUrl = null

    for (const api of apis) {
      try {
        const res = await axios.get(api, {
          headers: { "User-Agent": "Mozilla/5.0", "Accept": "application/json" },
          timeout: 20000
        })
        const data = res?.data
        // Cada API devuelve el link con nombre diferente, por eso buscamos todos
        audioUrl = data?.result?.url || data?.result?.download?.url || data?.result?.dl || data?.download?.url || data?.url || data?.result
        if (typeof audioUrl === "string" && audioUrl.startsWith("http")) break
        audioUrl = null
      } catch { continue }
    }

    if (!audioUrl) throw "La API no devolvió un audio válido"

    const cleanTitle = title.replace(/\.mp3$/i, "")

    await conn.sendMessage(chatId, {
      audio: { url: audioUrl },
      mimetype: "audio/mpeg",
      fileName: `${cleanTitle}.mp3`,
      ptt: false
    }, { quoted: msg })

    conn.sendMessage(chatId, { react: { text: "✅", key: msg.key } }).catch(() => {})

  } catch (e) {
    conn.sendMessage(chatId, {
      text: `❌ Error: ${typeof e === "string" ? e : "Fallo interno"}`
    }, { quoted: msg })
  }
}

handler.command = ["play", "ytplay"]
handler.help = ["play <texto>"]
handler.tags = ["descargas"]

export default handler