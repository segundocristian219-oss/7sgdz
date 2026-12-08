import axios from "axios"

function limpiar(t = "") {
  return t.replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim().slice(0, 60) || "spotify"
}

function puntaje(query, trackName, artistName) {
  const q = query.toLowerCase().split(" ").filter(w => w.length > 2)
  const titulo = (trackName || "").toLowerCase()
  const artista = (artistName || "").toLowerCase()
  let puntos = 0
  for (const palabra of q) {
    if (titulo.includes(palabra)) puntos += 3
    if (artista.includes(palabra)) puntos += 