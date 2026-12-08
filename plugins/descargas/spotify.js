import axios from "axios"

function limpiar(t = "") {
  return t.replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim().slice(0, 60) || "spotify"
}

const handler = async (msg, { conn, args }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()
  if (!query) return conn.sendMessage(chatId, { text: "Usa: .spotify mientras duermes junior h" }, { quoted: msg })

  try {
    await conn.sendMessage(chatId, { text: "🔍 Buscando en Spotify..." }, { quoted: msg })

    // Buscamos en la API de SpotifyDown, esta sí es de Spotify, no de iTunes
    // Así te da las de Spotify de verdad, no covers de iTunes
    let tracks = []

    try {
      const res = await axios.get(`https://api.spotifydown.com/search?query=${encodeURIComponent(query)}`, { timeout: 20000 })
      tracks = res.data?.data || res.data?.results || []
    } catch (e) { console.log("SpotifyDown falló, uso iTunes:", e.message) }

    // Si SpotifyDown falla, usamos iTunes pero con 10 resultados
    if (!tracks.length) {
      const it = await axios.get(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=10&country=MX`, { timeout: 15000 })
      tracks = it.data.results.map(r => ({
        title: r.trackName,
        artist: r.artistName,
        album: r.collectionName,
        cover: r.artworkUrl100?.replace("100x100", "600x600"),
        preview: r.previewUrl,
        spotifyUrl: `https://open.spotify.com/search/${encodeURIComponent(r.trackName + " " + r.artistName)}`
      }))
    } else {
      tracks = tracks.slice(0, 5).map(t => ({
        title: t.title || t.name,
        artist: t.artists?.join(", ") || t.artist,
        album: t.album,
        cover: t.cover || t.thumbnail,
        preview: t.preview || t.previewUrl,
        spotifyUrl: t.url || t.link || `https://open.spotify.com/search/${encodeURIComponent(t.title + " " + t.artist)}`,
        id: t.id
      }))
    }

    if (!tracks.length) throw new Error("No encontré nada")

    // Si solo hay 1 muy clara, la mandamos directo. Si hay varias parecidas, te dejamos elegir
    // Para que no te mande la que no es, te mandamos la lista
    let lista = "🎧 *Encontré estas, ¿cuál es?*\n\n"
    tracks.slice(0, 3).forEach((t, i) => {
      lista += `*${i + 1}.* ${t.title} - ${t.artist}\n`
    })
    lista += `\nResponde con el número, ejemplo: *1*\nO pon: *.spotify1*, *.spotify2*, *.spotify3*`

    // Guardamos las opciones en memoria para que el bot se acuerde
    if (!global.spotifyCache) global.spotifyCache = {}
    global.spotifyCache[chatId] = tracks.slice(0, 3)

    await conn.sendMessage(chatId, { text: lista }, { quoted: msg })

    // También te mandamos la primera por si es la buena, para no dejarte sin nada
    const t0 = tracks[0]
    if (t0.cover) {
      await conn.sendMessage(chatId, {
        image: { url: t0.cover },
        caption: `👆 Esta es la #1: *${t0.title} - ${t0.artist}*\nSi no es esa, responde con *2* o *3*`
      }, { quoted: msg })
    }

  } catch (e) {
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}` }, { quoted: msg })
  }
}

// Comando para elegir: .spotify2 te manda la #2
const handler2 = async (msg, { conn }) => {
  const chatId = msg.key.remoteJid
  const num = parseInt(msg.body?.replace(/\D/g, "") || "1")
  const lista = global.spotifyCache?.[chatId]
  if (!lista) return conn.sendMessage(chatId, { text: "Primero busca con .spotify nombre" }, { quoted: msg })
  const t = lista[num - 1]
  if (!t) return conn.sendMessage(chatId, { text: "Ese número no existe, pon 1, 2 o 3" }, { quoted: msg })

  await conn.sendMessage(chatId, {
    image: { url: t.cover },
    caption: `🎧 *${t.title}*\n👤 ${t.artist}\n💿 ${t.album || ""}\n\n▶️ ${t.spotifyUrl}`
  }, { quoted: msg })

  if (t.preview) {
    try {
      const dl = await axios.get(t.preview, { responseType: "arraybuffer", timeout: 30000 })
      await conn.sendMessage(chatId, { audio: Buffer.from(dl.data), mimetype: "audio/mpeg", fileName: `${limpiar(t.title)}.mp3` }, { quoted: msg })
    } catch {}
  }
}

handler.command = ["spotify", "sp"]
handler.help = ["spotify"]
handler.tags = ["descargas"]

handler2.command = ["spotify1", "spotify2", "spotify3", "sp1", "sp2", "sp3"]
handler2.help = ["spotify2"]
handler2.tags = ["descargas"]

// Exportamos los dos
export default handler
export { handler2 }