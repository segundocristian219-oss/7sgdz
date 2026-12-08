import axios from "axios"

const handler = async (msg, { conn, args }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()
  if (!query) return conn.sendMessage(chatId, { text: "Usa: .spotify mientras duermes junior h" }, { quoted: msg })

  await conn.sendMessage(chatId, { text: "🔍 Buscando..." }, { quoted: msg })

  try {
    // Buscamos 10 para escoger la mejor, no la primera
    const { data } = await axios.get(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=10&country=MX`, { timeout: 15000 })
    if (!data.results?.length) throw new Error("No encontré nada")

    // Puntaje: la que más se parezca al título y artista que escribiste
    const q = query.toLowerCase().split(" ").filter(w => w.length > 2)
    const mejores = data.results.map(r => {
      let puntos = 0
      const titulo = (r.trackName || "").toLowerCase()
      const artista = (r.artistName || "").toLowerCase()
      for (const p of q) {
        if (titulo.includes(p)) puntos += 3
        if (artista.includes(p)) puntos += 3
      }
      return { r, puntos }
    }).sort((a, b) => b.puntos - a.puntos)

    const r = mejores[0].r
    console.log("SPOTIFY elegido:", r.trackName, "-", r.artistName)

    // 1. Mandamos carátula
    await conn.sendMessage(chatId, {
      image: { url: r.artworkUrl100.replace("100x100", "600x600") },
      caption: `🎧 *${r.trackName}*\n👤 ${r.artistName}\n💿 ${r.collectionName}`
    }, { quoted: msg })

    // 2. Mandamos audio - ESTO ES LO QUE NO TE ESTABA LLEGANDO
    if (!r.previewUrl) {
      return conn.sendMessage(chatId, { text: "⚠️ Esta canción no tiene preview, pero arriba tienes la carátula." }, { quoted: msg })
    }

    const dl = await axios.get(r.previewUrl, { responseType: "arraybuffer", timeout: 30000 })
    console.log("SPOTIFY audio bytes:", dl.data.byteLength)

    await conn.sendMessage(chatId, {
      audio: Buffer.from(dl.data),
      mimetype: "audio/mpeg",
      fileName: `${r.trackName}.mp3`,
      ptt: false
    }, { quoted: msg })

  } catch (e) {
    console.log("SPOTIFY ERROR:", e)
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}` }, { quoted: msg })
  }
}

handler.command = ["spotify", "sp"]
handler.help = ["spotify"]
handler.tags = ["descargas"]
export default handler