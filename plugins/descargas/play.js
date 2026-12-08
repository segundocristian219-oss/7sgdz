import yts from "yt-search"
import { exec } from "child_process"
import fs from "fs"
import path from "path"

const handler = async (msg, { conn, args }) => {
  const chatId = msg.key.remoteJid
  const query = args.join(" ").trim()
  if (!query) return conn.sendMessage(chatId, { text: "Usa: .play nombre" }, { quoted: msg })

  try {
    await conn.sendMessage(chatId, { text: "🔍 Buscando..." }, { quoted: msg })
    const s = await yts(query)
    const v = s.videos[0]
    if (!v) return conn.sendMessage(chatId, { text: "No encontré nada" }, { quoted: msg })

    await conn.sendMessage(chatId, { text: `Encontré: ${v.title}\nBajando con yt-dlp... (puede tardar 15-30 seg)` }, { quoted: msg })

    const fileName = `play_${Date.now()}.mp3`
    const filePath = path.join(process.cwd(), fileName)

    // Baja solo el audio, sin video, para que sea rápido
    const cmd = `./yt-dlp -x --audio-format mp3 --audio-quality 5 --no-playlist --max-filesize 20M -o "${filePath}" "${v.url}"`

    await new Promise((resolve, reject) => {
      exec(cmd, { timeout: 90000 }, (err) => err ? reject(err) : resolve())
    })

    if (!fs.existsSync(filePath)) throw new Error("yt-dlp no creó el archivo")

    const buffer = fs.readFileSync(filePath)
    fs.unlinkSync(filePath)

    await conn.sendMessage(chatId, { audio: buffer, mimetype: "audio/mpeg", fileName: `${v.title.slice(0,50)}.mp3` }, { quoted: msg })

  } catch (e) {
    await conn.sendMessage(chatId, { text: "❌ Error real: " + e.message.slice(0, 400) }, { quoted: msg })
  }
}

handler.command = ["play"]
handler.help = ["play"]
handler.tags = ["descargas"]
export default handler