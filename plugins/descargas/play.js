const handler = async (msg, { conn }) => {
  const chatId = msg.key.remoteJid
  await conn.sendMessage(chatId, { text: "✅ EL PLAY SI CARGA, YA ME LEE EL BOT" }, { quoted: msg })
}
handler.command = ["play"]
handler.help = ["play"]
handler.tags = ["descargas"]
export default handler