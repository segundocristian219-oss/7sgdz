import axios from "axios"
import yts from "yt-search"
import ytdl from "@distube/ytdl-core"

// ===== CONFIG =====
const MAX_DURACION_SEG = 15 * 60 // 15 minutos max, para no saturar HidenCloud
const TIMEOUT_API = 20000
const TIMEOUT_DESCARGA = 90000

// Limpia el título para que no rompa el nombre del archivo
const limpiarTitulo = (t = "audio") =>
  t.replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim().slice(0, 60) || "audio"

// Busca el link de audio en cualquier formato que mande la API
const extraerAudioUrl = (data) => {
  if (!data) return null
  if (typeof data === "string" && data.startsWith("http")) return data
  return (
    data?.data?.download ||
    data?.data?.url ||
    data?.data?.audio ||
    data?.result?.url ||
    data?.result?.download?.url ||
    data?.result?.dl ||
    data?.result?.audio ||
    data?.download?.url ||
    data?.url ||
    null
  )
}

// Intenta bajar con ytdl-core directo, sin API externa
async function descargarConYtdl(url) {
  try {
    const info = await ytdl.getInfo(url)
    const format = ytdl.chooseFormat(info.formats, { quality: "highestaudio", filter: "audioonly" })
    if (!format?.url) return null
    const { data } = await axios.get(format.url, {
      responseType: "arraybuffer",
      timeout: TIMEOUT_DESCARGA,
      headers: { "User-Agent": "Mozilla/5.0" },
    })
    return Buffer.from(data)
  } catch (e) {
    console.log("[play] ytdl-core falló:", e.message)
    return null
  }
}

// Intenta con APIs externas, una por una
async function descargarConApis(url) {
  const apis = [
    `https://api.davidcyriltech.my.id/download/ytmp3?url=${encodeURIComponent(url)}`,
    `https://api.agatz.xyz/api/ytmp3?url=${encodeURIComponent(url)}`,
    `https://api.vreden.my.id/api/ytmp3?url=${encodeURIComponent(url)}`,
    `https://api.zenkey.my.id/api/download/ytmp3?url=${encodeURIComponent(url)}`,
  ]

  for (const api of apis) {
    try {
      console.log("[play] Probando API:", api.split("?")[0])
      const { data } = await axios.get(api, { timeout: TIMEOUT_API })
      const audioUrl = extraerAudioUrl(data)
      if (!audioUrl) continue

      const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: TIMEOUT_DESCARGA })
      if (dl.data?.byteLength > 1000) return Buffer.from(dl.data)
    } catch (e) {
      console.log("[play] API falló:", e.message)
      continue
    }
  }
  return null
}

const handler = async (msg, { conn, args, usedPrefix, command }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()

  if (!query) {
    return conn.sendMessage(chatId, {
      text: `🎵 *PLAY*\n\nUsa:\n${usedPrefix}${command} <nombre o link>\n\nEj:\n${usedPrefix}${command} bad bunny - monaco\n${usedPrefix}${command} https://youtu.be/xxxx`
    }, { quoted: msg })
  }

  const reaccionar = (text) =>
    conn.sendMessage(chatId, { react: { text, key: msg.key } }).catch(() => {})

  await reaccionar("🔍")

  try {
    // 1. Buscar
    const search = await yts(query)
    const video = search?.videos?.[0]
    if (!video) throw new Error("No encontré ningún resultado para eso")

    // 2. No bajar videos larguísimos
    if (video.seconds > MAX_DURACION_SEG) {
      await reaccionar("❌")
      return conn.sendMessage(chatId, {
        text: `❌ Ese video dura *${video.timestamp}*, solo bajo audios de menos de 15 minutos.\nBusca una versión más corta.`
      }, { quoted: msg })
    }

    // 3. Mandar info bonita
    await conn.sendMessage(chatId, {
      image: { url: video.thumbnail },
      caption:
        `🎵 *${video.title}*\n` +
        `👤 ${video.author?.name || "Desconocido"}\n` +
        `⏱️ ${video.timestamp} • 👁️ ${video.views?.toLocaleString() || "?"} vistas\n\n` +
        `⏳ Descargando audio...`
    }, { quoted: msg }).catch(() => {})

    await reaccionar("⏳")

    // 4. Descargar - primero directo, luego APIs
    let buffer = await descargarConYtdl(video.url)
    if (!buffer) buffer = await descargarConApis(video.url)
    if (!buffer) throw new Error("Todas las fuentes fallaron. Intenta de nuevo en 1 minuto.")

    // 5. Mandar audio
    await conn.sendMessage(chatId, {
      audio: buffer,
      mimetype: "audio/mpeg",
      fileName: `${limpiarTitulo(video.title)}.mp3`,
      ptt: false,
    }, { quoted: msg })

    await reaccionar("✅")

  } catch (e) {
    console.log("[play] ERROR:", e)
    await reaccionar("❌")
    await conn.sendMessage(chatId, {
      text: `❌ *No pude bajarlo*\n\nMotivo: ${e.message || "Error desconocido"}\n\nIntenta con otra canción o con el link directo de YouTube.`
    }, { quoted: msg })
  }
}

handler.command = ["play", "ytplay", "mp3"]
handler.help = ["play <nombre o link>"]
handler.tags = ["descargas"]
handler.limit = false

export default handler