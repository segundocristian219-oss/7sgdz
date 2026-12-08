import axios from "axios"

function limpiar(t = "") {
  return t.replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim().slice(0, 60) || "spotify"
}

function puntaje(query, trackName, artistName) {
  const q = query.toLowerCase().split(" ").filter(w => w.length > 2)
  const titulo = (trackName || "").toLowerCase()
  const artista = (artistName || "").toLowerCase()
  let puntos = 0
  for (const palabra of q) {
    if (titulo.includes(palabra)) puntos += 3
    if (artista.includes(palabra)) puntos += 2
  }
  if (titulo === query.toLowerCase()) puntos += 10
  return puntos
}

const handler = async (msg, { conn, args }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()

  // SIEMPRE RESPONDE, aunque no escribas nada
  if (!query) {
    return conn.sendMessage(chatId, { text: "🎧 Usa: .spotify mientras duermes junior h" }, { quoted: msg })
  }

  // ESTO ES LO QUE FALTABA: si algo falla arriba, igual te responde
  await conn.sendMessage(chatId, { text: "🔍 Buscando en Spotify..." }, { quoted: msg })

  try {
    const { data } = await axios.get(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=10&country=MX`, { timeout: 15000 })

    if (!data.results?.length) {
      return conn.sendMessage(chatId, { text: "❌ No encontré nada con ese nombre, intenta con artista: .spotify mientras duermes junior h" }, { quoted: msg })
    }

    const mejores = data.results
      .map(r => ({ r, puntos: puntaje(query, r.trackName, r.artistName) }))
      .sort((a, b) => b.puntos - a.puntos)

    const r = mejores[0].r

    await conn.sendMessage(chatId, {
      image: { url: r.artworkUrl100?.replace("100x100", "600x600") },
      caption: `🎧 *${r.trackName}*\n👤 ${r.artistName}\n💿 ${r.collectionName}\n\n▶️ https://open.spotify.com/search/${encodeURIComponent(r.trackName + " " + r.artistName)}`
    }, { quoted: msg })

    if (r.previewUrl) {
      const dl = await axios.get(r.previewUrl, { responseType: "arraybuffer", timeout: 30000 })
      await conn.sendMessage(chatId, { audio: Buffer.from(dl.data), mimetype: "audio/mpeg", fileName: `${limpiar(r.trackName)}.mp3` }, { quoted: msg })
    } else {
      await conn.sendMessage(chatId, { text: "⚠️ No hay preview, pero arriba tienes el link." }, { quoted: msg })
    }

  } catch (e) {
    await conn.sendMessage(chatId, { text: `❌ Error real: ${e.message}` }, { quoted: msg })
  }
}

handler.command = ["spotify", "sp"]
handler.help = ["spotify"]
handler.tags = ["descargas"]
export default handler