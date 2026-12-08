import { WAMessageStubType } from '@whiskeysockets/baileys'

const BOT_NAME = "Angel Bot • Michelle"
const ppCache = new Map()
const CACHE_TTL = 60_000

async function getProfilePic(conn, jid) {
  const cached = ppCache.get(jid)
  if (cached && Date.now() - cached.time < CACHE_TTL) return cached.url

  let url = null
  try {
    url = await conn.profilePictureUrl(jid, 'image')
  } catch {
    try {
      url = await conn.profilePictureUrl(jid, 'preview')
    } catch {}
  }
  if (url) ppCache.set(jid, { url, time: Date.now() })
  if (ppCache.size > 1000) {
    for (const [k, v] of ppCache) {
      if (Date.now() - v.time > CACHE_TTL) ppCache.delete(k)
    }
  }
  return url
}

function parseText(text, data) {
  return text.replace(/@user|@group|@desc/g, m =>
    m === '@user' ? data.user :
    m === '@group' ? data.group :
    data.desc
  )
}

async function sendEvent(conn, chatId, jid, text) {
  // Primero intentamos con foto, si falla la foto, mandamos solo texto para que no se pierda el welcome
  try {
    const pic = await getProfilePic(conn, jid)
    if (pic) {
      await conn.sendMessage(chatId, {
        image: { url: pic },
        caption: text,
        mentions: [jid]
      })
      return
    }
  } catch (e) {
    console.log("Welcome foto falló, mando solo texto:", e.message)
  }
  await conn.sendMessage(chatId, { text, mentions: [jid] })
}

export async function before(m, { conn, groupMetadata }) {
  try {
    const chatId = m.chat || m.key?.remoteJid
    // Si no es grupo, no hacemos nada
    if (!chatId?.endsWith("@g.us")) return true
    if (!m.messageStubType) return true

    // Si no hay DB o no hay chat, creamos uno por defecto, no nos caemos
    let chat = { welcome: true, sWelcome: null, sBye: null }
    try {
      let dbChat = global.db?.data?.chats?.[chatId]
      if (dbChat) chat = dbChat
      if (chat.welcome === undefined) chat.welcome = true
    } catch {}

    if (!chat.welcome) return true

    const groupName = groupMetadata?.subject || "Grupo"
    const groupDesc = groupMetadata?.desc || "Sin descripción"
    const users = m.messageStubParameters || []

    const byeMsgs = [
      `*——————————————*\n*@user*\n*TU AUSENCIA FUE COMO UN QLO*\n*CON OLOR A MRD* 😈\n*——————————————*`,
      `*——————————————*\n*@user*\n*ALGUIEN MENOS*\n*NADIE TE VA A EXTRAÑAR* 😈\n*——————————————*`
    ]

    for (const jid of users) {
      const user = `@${jid.split('@')[0]}`
      const data = { user, group: groupName, desc: groupDesc }

      if (m.messageStubType === WAMessageStubType.GROUP_PARTICIPANT_ADD) {
        const text = chat.sWelcome
          ? parseText(chat.sWelcome, data)
          : `» POR FIN LLEGAS\n» ${groupName}\n» ${user}\n» lee la descripcion\n\n» Siéntete como en tu casa`
        await sendEvent(conn, chatId, jid, text)
      }

      if (
        m.messageStubType === WAMessageStubType.GROUP_PARTICIPANT_LEAVE ||
        m.messageStubType === WAMessageStubType.GROUP_PARTICIPANT_REMOVE
      ) {
        const text = chat.sBye
          ? parseText(chat.sBye, data)
          : parseText(byeMsgs[Math.floor(Math.random() * byeMsgs.length)], data)
        await sendEvent(conn, chatId, jid, text)
      }
    }
    return true
  } catch (e) {
    console.log("WELCOME ERROR:", e.message)
    return true
  }
}