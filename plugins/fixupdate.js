import { exec } from 'child_process'

let handler = async (m, { conn }) => {
  const chatId = m.chat || m.key?.remoteJid
  await conn.sendMessage(chatId, { text: '⏳ Arreglando package.json...' }, { quoted: m })

  exec('git checkout -- package.json && git pull', (err, stdout, stderr) => {
    if (err) {
      return conn.sendMessage(chatId, { text: `❌ Sigue fallando:\n${stderr || err.message}` }, { quoted: m })
    }
    conn.sendMessage(chatId, { text: `✅ Ya quedó arreglado, ahora sí pon:\nUpdate` }, { quoted: m })
  })
}

handler.help = ['fixupdate']
handler.tags = ['owner']
handler.command = ['fixupdate']
handler.rowner = true
export default handler