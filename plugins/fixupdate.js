import { execSync } from 'child_process'

let handler = async (m, { conn }) => {
  const chatId = m.chat || m.key?.remoteJid
  try {
    await conn.sendMessage(chatId, { text: '⏳ Arreglando...' }, { quoted: m })
    let out = execSync('git checkout -- package.json', { encoding: 'utf-8' })
    await conn.sendMessage(chatId, { text: '✅ Listo, ya pon Update' }, { quoted: m })
  } catch (e) {
    await conn.sendMessage(chatId, { text: '❌ ' + e.message.slice(0, 500) }, { quoted: m })
  }
}

handler.help = ['fixupdate']
handler.tags = ['sticker']
handler.command = ['fixupdate']
export default handler