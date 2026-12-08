let handler = async (m, { conn }) => {}

handler.before = async function (m, { conn, groupMetadata }) {
  console.log("=== WELCOME DEBUG ===", "chat:", m.chat || m.key?.remoteJid, "stub:", m.messageStubType, "params:", m.messageStubParameters)
  return true
}

export default handler