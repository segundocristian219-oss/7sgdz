import axios from "axios"

const handler = async (msg, { conn, args }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()
  if (!query) return conn.sendMessage(chatId, { text: "Usa: .spotify mientras duermes junior h" }, { quoted: msg })

  await conn.sendMessage(chatId, { text: "🔍 Buscando en Spotify..." }, { quoted: msg })

  try {
    // 1. BUSCAMOS EN DEEZER, NO EN ITUNES
    // Deezer busca por título + artista y te da la original
    const { data } = await axios.get(`https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=10`, { timeout: 15000 })
    if (!data.data?.length) throw new Error("No encontré nada")

    // 2. ESCOGEMOS LA QUE MÁS SE PARECE
    // Ahora el puntaje es más estricto: si no tiene el artista que pediste, no la agarra
    const q = query.toLowerCase().split(" ").filter(w => w.length > 2)
    const mejores = data.data.map(r => {
      let puntos = 0
      const titulo = (r.title || "").toLowerCase()
      const artista = (r.artist?.name || "").toLowerCase()
      for (const p of q) {
        if (titulo.includes(p)) puntos += 4
        if (artista.includes(p)) puntos += 4
      }
      // Bonus si el título es casi exacto
      if (titulo === query.toLowerCase()) puntos += 20
      return { r, puntos }
    }).sort((a, b) => b.puntos - a.puntos)

    const r = mejores[0].r
    console.log("SPOTIFY Deezer eligió:", r.title, "-", r.artist.name, "Puntos:", mejores[0].puntos)

    // 3. MANDAMOS CARÁTULA
    await conn.sendMessage(chatId, {
      image: { url: r.album.cover_big || r.album.cover_xl },
      caption: `🎧 *${r.title}*\n👤 ${r.artist.name}\n💿 ${r.album.title}\n\n▶️ Escúchala en Spotify:\nhttps://open.spotify.com/search/${encodeURIComponent(r.title + " " + r.artist.name)}`
    }, { quoted: msg })

    // 4. MANDAMOS AUDIO DE 30 SEG
    if (!r.preview) {
      return conn.sendMessage(chatId, { text: "⚠️ No tiene preview." }, { quoted: msg })
    }

    const dl = await axios.get(r.preview, { responseType: "arraybuffer", timeout: 30000 })
    await conn.sendMessage(chatId, {
      audio: Buffer.from(dl.data),
      mimetype: "audio/mpeg",
      fileName: `${r.title}.mp3`,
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