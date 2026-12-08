import axios from "axios"

const handler = async (msg, { conn, args }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()
  if (!query) return conn.sendMessage(chatId, { text: "Usa: .spotify mientras duermes junior h" }, { quoted: msg })

  await conn.sendMessage(chatId, { text: "🔍 Buscando canción completa..." }, { quoted: msg })

  try {
    // 1. BUSCAMOS EN DEEZER PARA ENCONTRAR LA QUE ES (esto ya te funcionó)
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
    console.log("SPOTIFY buscando completa:", tituloFinal)

    await conn.sendMessage(chatId, {
      image: { url: r.album.cover_big },
      caption: `🎧 *${r.title}*\n👤 ${r.artist.name}\n💿 ${r.album.title}\n\n⏳ Bajando canción completa, espera un poco...`
    }, { quoted: msg })

    // 2. BUSCAMOS EL ID DE SPOTIFY PARA BAJARLA COMPLETA
    let audioUrl = null
    try {
      const spSearch = await axios.get(`https://api.spotifydown.com/search?query=${encodeURIComponent(tituloFinal)}`, { timeout: 20000 })
      const track = spSearch.data?.data?.[0] || spSearch.data?.results?.[0]
      if (track?.id) {
        const dlRes = await axios.get(`https://api.spotifydown.com/download?id=${track.id}`, { timeout: 30000 })
        audioUrl = dlRes.data?.data?.downloadLink || dlRes.data?.link
      }
    } catch (e) { console.log("SpotifyDown falló:", e.message) }

    // 3. SI SPOTIFYDOWN FALLA, USAMOS EL PREVIEW DE 30 SEG COMO RESPALDO
    if (!audioUrl) {
      await conn.sendMessage(chatId, { text: "⚠️ No pude bajar la completa, te mando el preview de 30 seg." }, { quoted: msg })
      audioUrl = r.preview
    }

    // 4. MANDAMOS EL AUDIO COMPLETO
    const dl = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 90000 })
    console.log("Audio bytes:", dl.data.byteLength, "≈", (dl.data.byteLength / 1024 / 1024).toFixed(2), "MB")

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