import axios from "axios"

const handler = async (msg, { conn, args }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()
  if (!query) return conn.sendMessage(chatId, { text: "Usa: .spotify mientras duermes junior h" }, { quoted: msg })

  await conn.sendMessage(chatId, { text: "🔍 Buscando canción completa..." }, { quoted: msg })

  try {
    // 1. BUSCAMOS EN DEEZER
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
      caption: `🎧 *${r.title}*\n👤 ${r.artist.name}\n💿 ${r.album.title}\n\n⏳ Bajando completa...`
    }, { quoted: msg })

    // 2. IMPORTAMOS LAS LIBRERÍAS ADENTRO, PARA QUE SI FALTAN, TE AVISE Y NO SE MUERA EL COMANDO
    let yts, ytdl
    try {
      yts = (await import("yt-search")).default
      ytdl = (await import("@distube/ytdl-core")).default
    } catch (e) {
      console.log("FALTAN LIBRERIAS:", e.message)
      return conn.sendMessage(chatId, { text: `❌ Te faltan las librerías, pon en la terminal:\n\nnpm install yt-search @distube/ytdl-core\n\nY luego reinicia el bot. Mientras tanto te mando el preview:` }, { quoted: msg })
    }

    const yt = await yts(tituloFinal)
    const video = yt.videos[0]
    if (!video) throw new Error("No encontré video en YouTube")
    console.log("YT:", video.url)

    const info = await ytdl.getInfo(video.url)
    const format = ytdl.chooseFormat(info.formats, { quality: "lowestaudio", filter: "audioonly" })
    if (!format?.url) throw new Error("YouTube no dio audio")

    const dl = await axios.get(format.url, { responseType: "arraybuffer", timeout: 90000, headers: { "User-Agent": "Mozilla/5.0" } })
    console.log("Audio bytes:", dl.data.byteLength)

    if (dl.data.byteLength < 100000) throw new Error("Audio muy pequeño, YouTube bloqueó")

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