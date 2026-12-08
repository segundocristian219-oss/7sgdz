import axios from "axios"

const handler = async (msg, { conn, args }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()
  if (!query) return conn.sendMessage(chatId, { text: "Usa: .spotify mientras duermes junior h" }, { quoted: msg })

  await conn.sendMessage(chatId, { text: "🔍 Buscando canción completa..." }, { quoted: msg })

  try {
    // 1. BUSCAMOS EN DEEZER PARA SABER CUÁL ES LA BUENA (esto ya te funcionó)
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
    console.log("Buscando completa YT:", tituloFinal)

    await conn.sendMessage(chatId, {
      image: { url: r.album.cover_big },
      caption: `🎧 *${r.title}*\n👤 ${r.artist.name}\n💿 ${r.album.title}\n\n⏳ Bajando canción completa, espera 20 seg...`
    }, { quoted: msg })

    // 2. BUSCAMOS EL VIDEO EN YOUTUBE
    let ytUrl = null
    try {
      const ytSearch = await axios.get(`https://api.siputzx.my.id/api/s/youtube?query=${encodeURIComponent(tituloFinal)}`, { timeout: 20000 })
      const video = ytSearch.data?.data?.[0]
      if (video?.url) ytUrl = video.url
      console.log("YT encontrado:", ytUrl)
    } catch (e) { console.log("YT search falló:", e.message) }

    if (!ytUrl) throw new Error("No encontré el video en YouTube")

    // 3. BAJAMOS EL MP3 COMPLETO DE YOUTUBE - PROBAMOS 2 APIS
    let audioUrl = null

    // API 1
    try {
      const d1 = await axios.get(`https://api.siputzx.my.id/api/d/ytmp3?url=${encodeURIComponent(ytUrl)}`, { timeout: 60000 })
      audioUrl = d1.data?.data?.dl || d1.data?.data?.download || d1.data?.dl
      console.log("API1 audio:", audioUrl ? "OK" : "falló")
    } catch (e) { console.log("API1 falló:", e.message) }

    // API 2 por si la 1 falla
    if (!audioUrl) {
      try {
        const d2 = await axios.get(`https://api.vreden.my.id/api/ytmp3?url=${encodeURIComponent(ytUrl)}`, { timeout: 60000 })
        audioUrl = d2.data?.result?.download?.url || d2.data?.result?.url || d2.data?.download
        console.log("API2 audio:", audioUrl ? "OK" : "falló")
      } catch (e) { console.log("API2 falló:", e.message) }
    }

    // Si las 2 fallan, mandamos preview
    if (!audioUrl) {
      await conn.sendMessage(chatId, { text: "⚠️ YouTube no respondió, te mando el preview de 30 seg." }, { quoted: msg })
      audioUrl = r.preview
    }

    // 4. MANDAMOS EL AUDIO COMPLETO
    const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 90000 })
    console.log("Audio final bytes:", dl.data.byteLength, "≈", (dl.data.byteLength / 1024 / 1024).toFixed(2), "MB")

    await conn.sendMessage(chatId, {
      audio: Buffer.from(dl.data),
      mimetype: "audio/mpeg",
      fileName: `${r.title} - ${r.artist.name}.mp3`,
      ptt: false
    }, { quoted: msg })

  } catch (e) {
    console.log("SPOTIFY ERROR:", e.message)
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}` }, { quoted: msg })
  }
}

handler.command = ["spotify", "sp"]
handler.help = ["spotify"]
handler.tags = ["descargas"]
export default handler