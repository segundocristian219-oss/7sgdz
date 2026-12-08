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

    // 2. BUSCAMOS EL VIDEO EN YOUTUBE SOLO PARA SACAR EL LINK, NO PARA BAJARLO
    const yts = (await import("yt-search")).default
    const yt = await yts(tituloFinal)
    const video = yt.videos[0]
    if (!video) throw new Error("No encontré video en YouTube")

    // 3. BAJAMOS CON COBALT, NO CON YTDL NI ESPEJOS
    // Cobalt tiene sus propios servidores, no usa espejos de YouTube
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
      console.log("Cobalt:", audioUrl ? "OK" : "falló - " + JSON.stringify(cobalt.data).slice(0,200))
    } catch (e) { console.log("Cobalt falló:", e.message) }

    // 4. SI COBALT FALLA, USAMOS SPOTIFYDOWN COMO RESPALDO, NO YOUTUBE
    if (!audioUrl) {
      try {
        const spSearch = await axios.get(`https://api.spotifydown.com/search?query=${encodeURIComponent(tituloFinal)}`, { timeout: 20000 })
        const track = spSearch.data?.data?.[0]
        if (track?.id) {
          const dl = await axios.get(`https://api.spotifydown.com/download?id=${track.id}`, { timeout: 30000 })
          audioUrl = dl.data?.data?.downloadLink || dl.data?.link
        }
        console.log("SpotifyDown:", audioUrl ? "OK" : "falló")
      } catch (e) { console.log("SpotifyDown falló:", e.message) }
    }

    if (!audioUrl) throw new Error("Cobalt y SpotifyDown están caídos, intenta en 2 min")

    // 5. MANDAMOS LA COMPLETA
    const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 90000, headers: { "User-Agent": "Mozilla/5.0" } })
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