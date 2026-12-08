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

    // 2. BUSCAMOS EL VIDEO EN YOUTUBE CON YT-SEARCH (esto sí jala, no es ytdl)
    let yts
    try {
      yts = (await import("yt-search")).default
    } catch {
      throw new Error("Falta yt-search, reinicia el bot")
    }

    const yt = await yts(tituloFinal)
    const video = yt.videos[0]
    if (!video) throw new Error("No encontré video en YouTube")
    console.log("YT:", video.url)

    // 3. BAJAMOS CON COBALT, NO CON YTDL - COBALT SÍ PASA EL "NOT A BOT"
    let audioUrl = null
    try {
      const cobalt = await axios.post("https://api.cobalt.tools", {
        url: video.url,
        isAudioOnly: true,
        aFormat: "mp3"
      }, {
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        timeout: 60000
      })
      audioUrl = cobalt.data?.url
      console.log("Cobalt:", audioUrl ? "OK" : cobalt.data)
    } catch (e) { console.log("Cobalt falló:", e.message) }

    // Si Cobalt falla, intentamos con otra API que también pasa el bloqueo
    if (!audioUrl) {
      try {
        const alt = await axios.get(`https://api.zenzxz.my.id/api/download/ytmp3?url=${encodeURIComponent(video.url)}`, { timeout: 60000 })
        audioUrl = alt.data?.result?.download || alt.data?.download || alt.data?.url
        console.log("API alt:", audioUrl ? "OK" : "falló")
      } catch (e) { console.log("API alt falló:", e.message) }
    }

    if (!audioUrl) throw new Error("YouTube sigue bloqueando, intenta en 1 min")

    // 4. MANDAMOS EL AUDIO COMPLETO
    const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 90000, headers: { "User-Agent": "Mozilla/5.0" } })
    console.log("Audio bytes:", dl.data.byteLength)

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