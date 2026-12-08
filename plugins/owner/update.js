import { exec } from 'child_process'

function run(cmd) {
  return new Promise((resolve) => {
    exec(cmd, { cwd: process.cwd(), maxBuffer: 1024 * 1024 * 5 }, (err, stdout, stderr) => {
      resolve({ out: (stdout || '') + (stderr || '') })
    })
  })
}

let handler = async (m, { conn }) => {
  const chatId = m.chat || m.key?.remoteJid
  await conn.sendMessage(chatId, { text: `⏳ *Actualizando...* Borrando cambios locales de package.json` }, { quoted: m })
  try {
    // Esto sí lo borra a fuerza, el checkout solo no bastaba
    await run('git reset --hard HEAD')
    await run('git clean -fd package.json')
    let r = await run('git pull')

    await conn.sendMessage(chatId, { text: `✅ *Ya quedó*\n\n\`\`\`${r.out.slice(-800)}\`\`\`\n\nAhora dale Restart morado en el panel.` }, { quoted: m })
  } catch (e) {
    await conn.sendMessage(chatId, { text: `❌ ${e.message}` }, { quoted: m })
  }
}

handler.help = ['update']
handler.tags = ['owner']
handler.command = ['update', 'actualizar']
export default handler