const BOT_NAME = "Angel Bot • Michelle"

const handler = async (msg, { conn, args }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()
  if (!query) return conn.sendMessage(chatId, { text: `🎧 ${BOT_NAME}\n\nUsa: .spotify mientras duermes junior h` }, { quoted: msg })

  await conn.sendMessage(chatId, { text: `🔍 ${BOT_NAME} buscando...` }, { quoted: msg })

  try {
    const res = await fetch(`https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=5`)
    const data = await res.json()
    if (!data.data?.length) throw new Error("No encontré nada")
    const r = data.data[0]

    await conn.sendMessage(chatId, {
      image: { url: r.album.cover_big },
      caption: `🎧 *${r.title}*\n👤 ${r.artist.name}\n💿 ${r.album.title}\n\n🤖 ${BOT_NAME}\n▶️ Escúchala completa aquí:\nhttps://open.spotify.com/search/${encodeURIComponent(r.title + " " + r.artist.name)}`
    }, { quoted: msg })

    const audioRes = await fetch(r.preview)
    const buffer = Buffer.from(await audioRes.arrayBuffer())
    await conn.sendMessage(chatId, {
      audio: buffer,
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