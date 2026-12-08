const BOT_NAME = "Angel Bot • Michelle"

let handler = async (m, { conn }) => {
  // Compatibilidad: tu bot a veces manda `m` y a veces `msg`
  const chatId = m.chat || m.key?.remoteJid
  const sender = m.sender || m.key?.participant || m.key?.remoteJid || "0@s.whatsapp.net"
  const userId = m.mentionedJid?.[0] || sender

  try {
    await conn.sendMessage(chatId, { react: { text: "🔥", key: m.key } })
  } catch {}

  try {
    let d = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Mexico_City" }))
    let locale = 'es'
    let week = d.toLocaleDateString(locale, { weekday: 'long' })
    let date = d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })
    let hourNow = d.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit', hour12: true }).replace('a. m.', 'A.M').replace('p. m.', 'P.M')

    let _uptime = process.uptime() * 1000
    let uptime = clockString(_uptime)

    // Si no hay plugins o no hay db, no se cae, solo manda menú vacío
    let plugins = global.plugins || {}
    let categories = {}
    for (let plugin of Object.values(plugins)) {
      if (!plugin.help || !plugin.tags) continue
      for (let tag of plugin.tags) {
        if (!categories[tag]) categories[tag] = []
        categories[tag].push(...plugin.help.map(cmd => `.${cmd}`))
      }
    }

    let username = "amigo"
    try {
      username = userId.split('@')[0]
    } catch {}

    let menuText = `
\`\`\`${week}, ${date}
${hourNow} Mexico City\`\`\`

👋 Hola @${username} Me Llamo ${global.namebot || BOT_NAME}, Espero Que Sea De Mucha Utilidad 🌍

⏰ Tiempo Activo: ${uptime} 🌍
`.trim()

    for (let [tag, cmds] of Object.entries(categories)) {
      let tagName = tag.toUpperCase().replace(/_/g, ' ')
      menuText += `\n\n╭─── ${tagName} ───╮\n${cmds.map(cmd => `│ 🚩 *-* ${cmd}`).join('\n')}\n╰────────────╯`
    }

    // Si el banner falla, mandamos solo texto para que no se pierda el menú
    try {
      if (global.banner) {
        await conn.sendMessage(chatId, {
          image: { url: global.banner },
          caption: menuText,
          contextInfo: { mentionedJid: [userId] }
        }, { quoted: m })
        return
      }
    } catch (e) {
      console.log("Banner falló, mando solo texto:", e.message)
    }

    await conn.sendMessage(chatId, {
      text: menuText,
      contextInfo: { mentionedJid: [userId] }
    }, { quoted: m })

  } catch (e) {
    console.log("MENU ERROR:", e)
    // Último intento: menú simple para que siempre responda algo
    await conn.sendMessage(chatId, { text: `👋 Hola, soy ${BOT_NAME}\n\nComandos:\n.menu\n.spotify <canción>\n.ping` }, { quoted: m })
  }
}

handler.command = ['menu', 'menú', 'help', 'menuall']
handler.help = ["Menuall"]
handler.tags = ["MENUS"]
export default handler

function clockString(ms) {
  let h = Math.floor(ms / 3600000)
  let m = Math.floor(ms / 60000) % 60
  let s = Math.floor(ms / 1000) % 60
  return `${h}h ${m}m ${s}s`
}