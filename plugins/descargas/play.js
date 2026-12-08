import axios from "axios"
import yts from "yt-search"
import ytdl from "@distube/ytdl-core"

const handler = async (msg, { conn, args, usedPrefix }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()
  if (!query) return conn.sendMessage(chatId, { text: "Usa: .play nombre de canción" }, { quoted: msg })

  try {
    await conn.sendMessage(chatId, { text: "🔍 Buscando..." }, { quoted: msg })
    const s = await yts(query)
    const v = s.videos[0]
    if (!v) return conn.sendMessage(chatId, { text: "No encontré nada" }, { quoted: msg })

    await conn.sendMessage(chatId, { text: `Encontré: ${v.title}\nAhora intento bajarlo...` }, { quoted: msg })

    let buffer = null

    // 1. INTENTO DIRECTO SIN API - este es el que más jala
    try {
      const info = await ytdl.getInfo(v.url)
      const format = ytdl.chooseFormat(info.formats, { quality: "highestaudio", filter: "audioonly" })
      if (format?.url) {
        const dl = await axios.get(format.url, { responseType: "arraybuffer", timeout: 90000, headers: { "User-Agent": "Mozilla/5.0" } })
        buffer = Buffer.from(dl.data)
        console.log("[play] Bajado con ytdl-core")
      }
    } catch (e) { console.log("[play] ytdl falló:", e.message) }

    // 2. SI LO DE ARRIBA FALLA, APIS SIN KEY - Agatz YA NO VA AQUÍ porque da 401
    if (!buffer) {
      const apis = [
        `https://api.davidcyriltech.my.id/download/ytmp3?url=${encodeURIComponent(v.url)}`,
        `https://api.vreden.my.id/api/ytmp3?url=${encodeURIComponent(v.url)}`,
        `https://api.zenkey.my.id/api/download/ytmp3?url=${encodeURIComponent(v.url)}`,
      ]
      for (const api of apis) {
        try {
          console.log("[play] Probando:", api.split("?")[0])
          const res = await axios.get(api, { timeout: 20000 })
          const d = res.data
          const audioUrl = d?.result?.url || d?.result?.download?.url || d?.result?.dl || d?.download?.url || d?.url || d?.data?.download || d?.data?.url
          if (!audioUrl) continue
          const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 90000 })
          if (dl.data?.byteLength > 1000) {