import axios from "axios"
import yts from "yt-search"

// ================= CONFIG =================
// No hay keys, no hay API de paga, todo gratis

// ================= HELPERS =================
function limpiar(t = "") {
  return t.replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim().slice(0, 60) || "audio"
}

function sacarID(texto) {
  const m = texto.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|watch\?v=)([A-Za-z0-9_-]{11})/)
  return m ? m[1] : null
}

// ================= HANDLER =================
const handler = async (msg, { conn, args }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()

  if (!query) {
    return conn.sendMessage(chatId, {
      text: "🎵 *PLAY*\n\nUsa:\n.play bad bunny\n.play https://youtu.be/xxxx"
    }, { quoted: msg })
  }

  try {
    await conn.sendMessage(chatId, { text: "🔍 Buscando..." }, { quoted: msg })

    // 1. CONSEGUIR VIDEO
    let video = null
    const id = sacarID(query)

    if (id) {
      const info = await yts({ videoId: id })
      video = {
        title: info.title || "Video de YouTube",
        url: `https://youtube.com/watch?v=${id}`,
        thumbnail: info.thumbnail,
        author: info.author?.name || "Desconocido",
        timestamp: info.timestamp || "?",
      }
    } else {
      const busqueda = await yts(query)
      const v = busqueda.videos[0]
      if (!v) throw new Error("No encontré nada con ese nombre")
      video = v
    }

    // 2. MANDAR CARÁTULA
    await conn.sendMessage(chatId, {
      image: { url: video.thumbnail },
      caption: `🎵 *${video.title}*\n👤 ${video.author?.name || video.author}\n⏱️ ${video.timestamp}\n\n⏳ Bajando audio...`
    }, { quoted: msg })

    // 3. INTENTAR BAJAR AUDIO
    let buffer = null
    let ultimoError = ""

    const APIS = [
      `https://api.davidcyriltech.my.id/download/ytmp3?url=${encodeURIComponent(video.url)}`,
      `https://api.siputzx.my.id/api/d/ytmp3?url=${encodeURIComponent(video.url)}`,
      `https://api.vreden.my.id/api/ytmp3?url=${encodeURIComponent(video.url)}`,
    ]

    for (const api of APIS) {
      try {
        const res = await axios.get(api, { timeout: 20000 })
        const d = res.data
        const audioUrl = d?.result?.url || d?.result?.download?.url || d?.result?.dl || d?.download?.url || d?.url || d?.data?.download || d?.data?.url
        if (!audioUrl) continue

        const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 90000 })
        if (dl.data?.byteLength > 1000) {
          buffer = Buffer.from(dl.data)
          break
        }
      } catch (e) {
        ultimoError = e.message
        continue
      }
    }

    // 4. SI JALÓ, MANDA AUDIO. SI NO, MANDA LINK Y NO TE DEJA EN VISTO
    if (buffer) {
      await conn.sendMessage(chatId, {
        audio: buffer,
        mimetype: "audio/mpeg",
        fileName: `${limpiar(video.title)}.mp3`
      }, { quoted: msg })
    } else {
      await conn.sendMessage(chatId, {
        text: `⚠️ No pude bajar el mp3 porque las APIs gratis están caídas ahorita (${ultimoError}).\n\nPero aquí lo escuchas:\n▶️ ${video.url}`
      }, { quoted: msg })
    }

  } catch (e) {
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}` }, { quoted: msg })
  }
}

handler.command = ["play"]
handler.help = ["play"]
handler.tags = ["descargas"]

export default handler