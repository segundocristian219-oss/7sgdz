const handler = async (msg, { conn }) => {
  await conn.sendMessage(msg.key.remoteJid, { text: "✅ SPOTIFY SI CARGA" }, { quoted: msg })
}
handler.command = ["spotify"]
handler.help = ["spotify"]
handler.tags = ["descargas"]
export default handler