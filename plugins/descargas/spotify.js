import axios from "axios"

// ================= HELPERS =================
function limpiar(t = "") {
  return t.replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim().slice(0, 60) || "spotify"
}

function esLinkSpotify(texto) {
  return texto.includes("open.spotify.com/track/") || texto.includes("spotify:track:")
}

function sacarIDSpotify(link) {
  const m = link.match(/track\/([A-Za-z0-9]{22})/)
  return m ? m[1] : null
}

// ================= HANDLER =================
const handler = async (msg, { conn, args }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()

  if (!query) {
    return conn.sendMessage(chatId, {
      text: "🎧 *SPOTIFY*\n\nUsa:\n.spotify bad bunny\n.spotify https://open.spotify.com/track/xxxx"
    }, { quoted: msg })
  }

  try {
    await conn.sendMessage(chatId, { text: "🔍 Buscando en Spotify..." }, { quoted: msg })

    let track = null

    // 1. SI ES LINK DE SPOTIFY
    if (esLinkSpotify(query)) {
      const id = sacarIDSpotify(query)
      if (!id) throw new Error("Link de Spotify inválido")

      // Usamos oEmbed oficial de Spotify, no necesita key
      const { data } = await axios.get(`https://open.spotify.com/oembed?url=https://open.spotify.com/track/${id}`, { timeout: 15000 })
      track = {
        title: data.title || "Canción de Spotify",
        author: data.author_name || "Desconocido",
        thumbnail: data.thumbnail_url,
        url: `https://open.spotify.com/track/${id}`,
        preview: null, // oEmbed no da preview, lo buscamos abajo por nombre
      }
      // Buscamos el preview por nombre en iTunes
      try {
        const it = await axios.get(`https://itunes.apple.com/search?term=${encodeURIComponent(track.title)}&media=music&limit=1`, { timeout: 15000 })
        track.preview = it.data.results[0]?.previewUrl || null
        if (it.data.results[0]?.artworkUrl100) track.thumbnail = it.data.results[0].artworkUrl100.replace("100x100", "600x600")
      } catch {}
    } else {
      // 2. SI ES NOMBRE, BUSCAMOS EN ITUNES (preview oficial de 30 seg, gratis y no se cae)
      const { data } = await axios.get(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&limit=1&country=MX`, { timeout: 15000 })
      const r = data.results[0]
      if (!r) throw new Error("No encontré esa rola en Spotify")

      track = {
        title: r.trackName,
        author: r.artistName,
        thumbnail: r.artworkUrl100?.replace("100x100", "600x600"),
        url: `https://open.spotify.com/search/${encodeURIComponent(r.trackName + " " + r.artistName)}`,
        preview: r.previewUrl,
        album: r.collectionName,
        duration: r.trackTimeMillis ? `${Math.floor(r.trackTimeMillis / 60000)}:${String(Math.floor((r.trackTimeMillis % 60000) / 1000)).padStart(2, "0")}` : "?",
      }
    }

    // 3. MANDAR CARÁTULA
    await conn.sendMessage(chatId, {
      image: { url: track.thumbnail },
      caption: `🎧 *${track.title}*\n👤 ${track.author}\n💿 ${track.album || "Single"}\n⏱️ ${track.duration || ""}\n\n▶️ Escúchala en Spotify:\n${track.url}`
    }, { quoted: msg })

    // 4. MANDAR PREVIEW DE 30 SEG SI HAY
    if (track.preview) {
      const dl = await axios.get(track.preview, { responseType: "arraybuffer", timeout: 30000 })
      await conn.sendMessage(chatId, {
        audio: Buffer.from(dl.data),
        mimetype: "audio/mpeg",
        fileName: `${limpiar(track.title)}.mp3`,
        ptt: false,
      }, { quoted: msg })
    } else {
      await conn.sendMessage(chatId, { text: "⚠️ No encontré preview de 30 seg, pero arriba tienes el link de Spotify para escucharla completa." }, { quoted: msg })
    }

  } catch (e) {
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}` }, { quoted: msg })
  }
}

handler.command = ["spotify", "sp", "spotifyplay"]
handler.help = ["spotify <nombre o link>"]
handler.tags = ["descargas"]

export default handler