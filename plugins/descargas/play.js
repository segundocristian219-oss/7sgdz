import axios from "axios"
import yts from "yt-search"
import ytdl from "@distube/ytdl-core"

const handler = async (msg, { conn, args, usedPrefix, command }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()

  if (!query)
    return conn.sendMessage(chatId, {
      text: `✳️ Usa:\n${usedPrefix}${command} <nombre>\nEj: ${usedPrefix}${command} mientras duermes`
    }, { quoted: msg })

  conn.sendMessage(chatId, { react: { text: "⏳", key: msg.key } }).catch(() => {})

  try {
    const search = await yts(query)
    const video = search?.videos?.[0]
    if (!video) throw "No se encontró ningún resultado"

    const title = video.title
    const author = video.author?.name || "Desconocido"
    const duration = video.timestamp || "Desconocida"
    const thumb = video.thumbnail
    const link = video.url

    await conn.sendMessage(chatId, {
      image: { url: thumb },
      caption: `🎵 *Título:* ${title}\n👤 *Artista:* ${author}\n⏱️ *Duración:* ${duration}`.trim()
    }, { quoted: msg }).catch(() => {})

    // 1er intento: bajar directo con ytdl-core, sin API
    let audioBuffer = null
    try {
      const info = await ytdl.getInfo(link)
      const format = ytdl.chooseFormat(info.formats, { quality: "highestaudio", filter: "audioonly" })
      if (format?.url) {
        const dl = await axios.get(format.url, { responseType: "arraybuffer", timeout: 60000, headers: { "User-Agent": "Mozilla/5.0" } })
        audioBuffer = Buffer.from(dl.data)
      }
    } catch (e) {
      console.log("ytdl-core falló, probando APIs:", e.message)
    }

    // 2do intento: si ytdl falla, prueba APIs de respaldo
    if (!audioBuffer) {
      const apis = [
        `https://api.davidcyriltech.my.id/download/ytmp3?url=${encodeURIComponent(link)}`,
        `https://api.vreden.my.id/api/ytmp3?url=${encodeURIComponent(link)}`
      ]
      for (const api of apis) {
        try {
          const res = await axios.get(api, { timeout: 20000 })
          const data = res?.data
          const url = data?.result?.url || data?.result?.download?.url || data?.result?.dl || data?.download?.url || data?.url
          if (url && url.startsWith("http")) {
            const dl = await axios.get(url, { responseType: "arraybuffer", timeout: 60000 })
            audioBuffer = Buffer.from(dl.data)
            break
          }
        } catch { continue }
      }
    }

    if (!audioBuffer) throw "No se pudo descargar el audio, intenta con otra canción"

    const cleanTitle = title.replace(/[^\w\s-]/gi, "").slice(0, 60)

    await conn.sendMessage(chatId, {
      audio: audioBuffer,
      mimetype: "audio/mpeg",
      fileName: `${cleanTitle}.mp3`,
      ptt: false
    }, { quoted: msg })

    conn.sendMessage(chatId, { react: { text: "✅", key: msg.key } }).catch(() => {})

  } catch (e) {
    conn.sendMessage(chatId, {
      text: `❌ Error: ${typeof e === "string" ? e : e.message || "Fallo interno"}`
    }, { quoted: msg })
  }
}

handler.command = ["play", "ytplay"]
handler.help = ["play <texto>"]
handler.tags = ["descargas"]

export default handler