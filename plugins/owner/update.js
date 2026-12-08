import { exec } from 'child_process'

function run(cmd) {
  return new Promise((resolve) => {
    exec(cmd, { maxBuffer: 1024 * 1024 * 5 }, (err, stdout, stderr) => {
      resolve({ err, out: (stdout || '') + (stderr || '') })
    })
  })
}

let handler = async (m, { conn }) => {
  const chatId = m.chat || m.key?.remoteJid

  await conn.sendMessage(chatId, { text: `⏳ *Actualizando bot...*\n\n1/3 Arreglando package.json...` }, { quoted: m })

  try {
    // 1. Arregla el package.json que te daba error
    let r1 = await run('git checkout -- package.json')
    // 2. Baja los cambios
    await conn.sendMessage(chatId, { text: `⏳ *Actualizando bot...*\n\n2/3 Bajando actualización...` }, { quoted: m })
    let r2 = await run('git pull')

    // 3. Instala si hay algo nuevo
    await conn.sendMessage(chatId, { text: `⏳ *Actualizando bot...*\n\n3/3 Instalando...` }, { quoted: m })
    let r3 = await run('npm install --omit=dev')

    let log = (r2.out || '').slice(-800) || 'Sin salida'
    let log2 = (r3.out || '').slice(-500) || ''

    await conn.sendMessage(chatId, { text: `✅ *Actualización terminada*\n\n\`\`\`${log}\`\`\`\n\nReinicia el bot en el panel para aplicar los cambios.` }, { quoted: m })

  } catch (e) {
    await conn.sendMessage(chatId, { text: `❌ *Error en update:*\n${e.message}` }, { quoted: m })
  }
}

handler.help = ['update']
handler.tags = ['owner']
handler.command = ['update', 'actualizar']
export default handler