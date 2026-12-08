import { WAMessageStubType } from '@whiskeysockets/baileys'

const BOT_NAME = "Angel Bot • Michelle"

let handler = async (m, { conn }) => {}

handler.before = async function (m, { conn, groupMetadata }) {
  try {
    const chatId = m.chat || m.key?.remoteJid
    if (!chatId?.endsWith("@g.us")) return true
    if (!m.messageStubType && m.messageStubType !== 0) return true

    // Códigos de Baileys: 27 = entró, 28 = salió, 29 = lo sacaron, 32 = salió
    // Usamos número y nombre para que jale en cualquier versión
    let stub = m.messageStubType
    let isAdd = stub === 27 || stub === WAMessageStubType.GROUP_PARTICIPANT_ADD
    let isLeave = stub === 28 || stub === 29 || stub === 32 || stub === WAMessageStubType.GROUP_PARTICIPANT_LEAVE || stub === WAMessageStubType.GROUP_PARTICIPANT_REMOVE

    if (!isAdd && !isLeave) return true

    // Si no hay chat en DB, lo creamos con welcome en true para que no se bloquee
    if (!global.db) global.db = { data: { chats: {} } }
    if (!global.db.data.chats) global.db.data.chats = {}
    if (!global.db.data.chats[chatId]) global.db.data.chats[chatId] = { welcome: true }
    let chat = global.db.data.chats[chatId]
    if (chat.welcome === undefined) chat.welcome = true
    if (!chat.welcome) {
      console.log("WELCOME bloqueado, está en OFF en", chatId)
      return true
    }

    const groupName = groupMetadata?.subject || "Grupo"
    const users = m.messageStubParameters || []
    if (!users.length) {
      console.log("WELCOME sin usuarios, stub:", stub)
      return true
    }

    for (const jid of users) {
      const user = `@${jid.split('@')[0]}`

      let text = ""
      if (isAdd) {
        text = chat.sWelcome
          ? chat.sWelcome.replace(/@user/g, user).replace(/@group/g, groupName)
          : `» POR FIN LLEGAS\n» ${groupName}\n» ${user}\n» lee la descripcion\n\n» Siéntete como en tu casa`
      } else {
        text = chat.sBye
          ? chat.sBye.replace(/@user/g, user).replace(/@group/g, groupName)
          : `*——————————————*\n*${user}*\n*TU AUSENCIA FUE COMO UN QLO*\n*CON OLOR A MRD* 😈\n*——————————————*`
      }

      // Primero con foto, si falla la foto, solo texto para que no se pierda
      try {
        let pic = null
        try { pic = await conn.profilePictureUrl(jid, 'image') } catch {}
        if (pic) {
          await conn.sendMessage(chatId, { image: { url: pic }, caption: text, mentions: [jid] })
          continue
        }
      } catch (e) {
        console.log("Welcome foto falló:", e.message)
      }
      await conn.sendMessage(chatId, { text, mentions: [jid] })
    }
    return true
  } catch (e) {
    console.log("WELCOME ERROR:", e)
    return true
  }
}

export default handler