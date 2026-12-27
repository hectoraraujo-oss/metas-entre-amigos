/** Achica la foto a JPEG antes de subirla. De paso le quita la ubicación y demás datos que guarda la cámara. */
export async function achica(f: Blob, lado = 1080, cuadrada = false): Promise<Blob> {
  const url = URL.createObjectURL(f)
  try {
    const i = new Image()
    i.src = url
    await i.decode() // Safari abre HEIC y respeta la orientación
    const w = i.naturalWidth, h = i.naturalHeight, m = Math.min(w, h)
    const [sx, sy, sw, sh] = cuadrada ? [(w - m) / 2, (h - m) / 2, m, m] : [0, 0, w, h]
    const k = Math.min(1, lado / Math.max(sw, sh))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(sw * k))
    c.height = Math.max(1, Math.round(sh * k))
    const x = c.getContext('2d')!
    x.fillStyle = '#fff'
    x.fillRect(0, 0, c.width, c.height)
    x.drawImage(i, sx, sy, sw, sh, 0, 0, c.width, c.height)
    return await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('sin foto'))), 'image/jpeg', 0.82))
  } finally {
    URL.revokeObjectURL(url)
  }
}
