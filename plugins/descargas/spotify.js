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
      caption: `🎧 *${r.title}*\n👤 ${r.artist.name}\n💿 ${r.album.title}\n\n🤖 ${BOT_NAME}\n⏳ Bajando canción completa...`
    }, { quoted: msg })

    // 2. IMPORTAMOS ADENTRO PARA QUE NO SE MUERA EL COMANDO SI FALTA ALGO
    let yts, ytdl
    try {
      yts = (await import("yt-search")).default
      ytdl = (await import("@distube/ytdl-core")).default
    } catch (e) {
      return conn.sendMessage(chatId, { text: `❌ ${BOT_NAME} - Faltan librerías, reinicia el bot para que se instalen solas.` }, { quoted: msg })
    }

    const yt = await yts(tituloFinal)
    const video = yt.videos[0]
    if (!video) throw new Error("No encontré video en YouTube")

    const info = await ytdl.getInfo(video.url)
    const format = ytdl.chooseFormat(info.formats, { quality: "lowestaudio", filter: "audioonly" })
    if (!format?.url) throw new Error("YouTube no dio audio")

    const dl = await axios.get(format.url, { responseType: "arraybuffer", timeout: 90000, headers: { "User-Agent": "Mozilla/5.0" } })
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