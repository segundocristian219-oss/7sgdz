import axios from "axios"

function limpiar(t = "") {
  return t.replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim().slice(0, 60) || "spotify"
}

// Le da puntos a cada resultado: mientras más se parezca al título y al artista, más puntos
function puntaje(query, trackName, artistName) {
  const q = query.toLowerCase().split(" ").filter(w => w.length > 2)
  const titulo = trackName.toLowerCase()
  const artista = artistName.toLowerCase()
  let puntos = 0
  for (const palabra of q) {
    if (titulo.includes(palabra)) puntos += 3
    if (artista.includes(palabra)) puntos += 2
    if (titulo === palabra) puntos += 5
  }
  // Si el título es exactamente igual, muchos puntos
  if (titulo === query.toLowerCase()) puntos += 10
  return puntos
}

const handler = async (msg