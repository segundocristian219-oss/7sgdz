import { execSync } from 'child_process'

let handler = async (m, { conn }) => {
  const chatId = m.chat || m.key?.remoteJid
  try {
    await conn.sendMessage(chatId, { text: '⏳ Arreglando package.json...' }, { quoted: m })
    let out = execSync('git checkout -- package.json && git pull', { encoding: 'utf-8' })
    await conn.sendMessage(chatId, { text: '✅ Ya quedó arreglado, ahora sí pon:\nUpdate\n\n' + out.slice(0, 500) }, { quoted: m })
  } catch (e) {
    await conn.sendMessage(chatId, { text: '❌ Error: ' + (e.message || e).toString().slice(0, 500) }, { quoted: m })
  }
}

handler.help = ['fixupdate']
handler.tags = ['owner']
handler.command = ['fixupdate']
handler.owner = true
export default handler