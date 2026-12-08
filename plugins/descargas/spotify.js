import axios from "axios"
import yts from "yt-search"
import ytdl from "@distube/ytdl-core"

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
    console.log("Buscando completa YT directo:", tituloFinal)

    await conn.sendMessage(chatId, {
      image: { url: r.album.cover_big },
      caption: `🎧 *${r.title}*\n👤 ${r.artist.name}\n💿 ${r.album.title}\n\n⏳ Bajando canción completa, espera 20 seg...`
    }, { quoted: msg })

    // 2. BUSCAMOS EN YOUTUBE DIRECTO, SIN API EXTERNA
    const yt = await yts(tituloFinal)
    const video = yt.videos[0]
    if (!video) throw new Error("No encontré el video en YouTube")
    console.log("YT directo:", video.title, video.url)

    // 3. BAJAMOS EL AUDIO DIRECTO DE YOUTUBE, SIN API
    // Escogemos el audio más liviano para que no se trabe en HidenCloud
    const info = await ytdl.getInfo(video.url)
    const format = ytdl.chooseFormat(info.formats, { quality: "lowestaudio", filter: "audioonly" })
    if (!format?.url) throw new Error("No se pudo obtener audio de YouTube")

    const dl = await axios.get(format.url, { responseType: "arraybuffer", timeout: 90000, headers: { "User-Agent": "Mozilla/5.0" } })
    console.log("Audio final bytes:", dl.data.byteLength, "≈", (dl.data.byteLength / 1024 / 1024).toFixed(2), "MB")

    // Si pesa menos de 100KB es que es un error, no la canción
    if (dl.data.byteLength < 100000) throw new Error("Audio muy pequeño, YouTube bloqueó la descarga")

    await conn.sendMessage(chatId, {
      audio: Buffer.from(dl.data),
      mimetype: "audio/mpeg",
      fileName: `${r.title} - ${r.artist.name}.mp3`,
      ptt: false
    }, { quoted: msg })

  } catch (e) {
    console.log("SPOTIFY ERROR:", e.message)
    await conn.sendMessage(chatId, { text: `❌ Error: ${e.message}\n\nSi dice "Status code 410" es YouTube bloqueando, prueba de nuevo en 1 min.` }, { quoted: msg })
  }
}

handler.command = ["spotify", "sp"]
handler.help = ["spotify"]
handler.tags = ["descargas"]
export default handler