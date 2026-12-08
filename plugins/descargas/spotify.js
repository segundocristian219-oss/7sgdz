import axios from "axios"

const BOT_NAME = "Angel Bot • Michelle"

const handler = async (msg, { conn, args }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()
  if (!query) return conn.sendMessage(chatId, { text: `🎧 ${BOT_NAME}\n\nUsa: .spotify mientras duermes junior h` }, { quoted: msg })

  await conn.sendMessage(chatId, { text: `🔍 ${BOT_NAME} buscando canción completa...` }, { quoted: msg })

  try {
    // 1. BUSCAMOS EN DEEZER PARA SABER CUÁL ES LA BUENA
    const search = await axios.get(`https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=5`, { timeout: 15000 })
    if (!search.data.data?.length) throw new Error("No encontré nada")

    const q = query.toLowerCase().split(" ").filter(w => w.length > 2)
    const mejores = search.data.data.map(r => {
      let puntos = 0
      const titulo = (r.title || "").toLowerCase()
      const artista = (r.artist?.name || "").toLowerCase()
      for (const p of q) {
        if (titulo.includes(p)) puntos += 4
        if (artista.includes(p)) puntos += 4
      }
      return { r, puntos }
    }).sort((a, b) => b.puntos - a.puntos)

    const r = mejores[0].r
    const tituloFinal = `${r.title} ${r.artist.name}`

    await conn.sendMessage(chatId, {
      image: { url: r.album.cover_big },
      caption: `🎧 *${r.title}*\n👤 ${r.artist.name}\n💿 ${r.album.title}\n\n🤖 ${BOT_NAME}\n⏳ Bajando canción COMPLETA, espera 20 seg...`
    }, { quoted: msg })

    // 2. BUSCAMOS EL VIDEO EN YOUTUBE
    const yts = (await import("yt-search")).default
    const yt = await yts(tituloFinal)
    const video = yt.videos[0]
    if (!video) throw new Error("No encontré video")
    console.log("YT:", video.url)

    let audioUrl = null

    // MÉTODO 1 - COBALT, NO USA YTDL, USA SUS PROPIOS SERVIDORES
    try {
      const c = await axios.post("https://api.cobalt.tools", {
        url: video.url,
        isAudioOnly: true,
        aFormat: "mp3"
      }, { headers: { "Content-Type": "application/json", "Accept": "application/json" }, timeout: 60000 })
      audioUrl = c.data?.url
      console.log("Cobalt:", audioUrl ? "OK" : "falló")
    } catch (e) { console.log("Cobalt falló:", e.message) }

    // MÉTODO 2 - PIPED, ESPEJO DE YOUTUBE SIN BLOQUEO
    if (!audioUrl) {
      try {
        const videoId = video.videoId
        const p = await axios.get(`https://piped.video/api/streams/${videoId}`, { timeout: 60000 })
        // Buscamos el audio más liviano
        const audio = p.data?.audioStreams?.sort((a, b) => a.bitrate - b.bitrate)[0]
        audioUrl = audio?.url
        console.log("Piped:", audioUrl ? "OK" : "falló")
      } catch (e) { console.log("Piped falló:", e.message) }
    }

    // MÉTODO 3 - INVIDIOUS, OTRO ESPEJO
    if (!audioUrl) {
      try {
        const videoId = video.videoId
        const inv = await axios.get(`https://inv.nadeko.net/api/v1/videos/${videoId}`, { timeout: 60000 })
        const adaptive = inv.data?.adaptiveFormats?.find(f => f.type?.startsWith("audio"))
        audioUrl = adaptive?.url
        console.log("Invidious:", audioUrl ? "OK" : "falló")
      } catch (e) { console.log("Invidious falló:", e.message) }
    }

    if (!audioUrl) throw new Error("YouTube y sus espejos están bloqueados ahorita, intenta en 5 min")

    // 3. MANDAMOS LA COMPLETA
    const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 90000, headers: { "User-Agent": "Mozilla/5.0" } })
    console.log("Audio final:", (dl.data.byteLength / 1024 / 1024).toFixed(2), "MB")
    if (dl.data.byteLength < 100000) throw new Error("Audio muy pequeño")

    await conn.sendMessage(chatId, {
      audio: Buffer.from(dl.data),
      mimetype: "audio/mpeg",
      fileName: `${r.title} - ${r.artist.name}.mp3`,
      ptt: false
    }, { quoted: msg })

  } catch (e) {
    await conn.sendMessage(chatId, { text: `❌ ${BOT_NAME} Error: ${e.message}` }, { quoted: msg })
  }
}

handler.command = ["spotify", "sp"]
handler.help = ["spotify"]
handler.tags = ["descargas"]
export default handler