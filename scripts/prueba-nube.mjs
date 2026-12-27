// Juega contra la base en línea del .env con gente inventada y luego borra todo lo suyo.
// Solo para el proyecto de PRUEBA. Se corre con: npm run prueba:nube
import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'

const URL_ = process.env.VITE_SUPABASE_URL, LLAVE = process.env.VITE_SUPABASE_KEY
if (!URL_ || !LLAVE) throw new Error('Falta .env')
let mal = 0
const di = (ok, texto, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'bien' : 'MAL '}  ${texto}${extra ? `  (${extra})` : ''}`) }
const cliente = () => createClient(URL_, LLAVE, { auth: { persistSession: false, autoRefreshToken: false } })
const FOTO = new Blob([Buffer.from('/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==', 'base64')], { type: 'image/jpeg' })
const meta = { tipo: 'constancia', titulo: 'Hacer ejercicio', hoy: 1, confianza: 6, prueba: 'Mi reloj', dias: 1 }

async function persona(nombre) {
  const s = cliente()
  const { error } = await s.auth.signInAnonymously()
  if (error) throw new Error(`Registro anónimo: ${error.message}`)
  const p = {
    s, nombre,
    llama: async (fn, args = {}) => { const { data, error: e } = await s.rpc(fn, args); if (e) throw Object.assign(new Error(e.message), { code: e.code }); return data },
    pone: async () => { const e = await p.llama('estado'); p.id = e.yo; p.grupo = e.grupo.id; p.carpeta = `${p.grupo}/${p.id}` },
  }
  return p
}
const falla = async (f) => { try { await f(); return null } catch (e) { return e.message } }
const fotos = (p) => p.s.storage.from('fotos')
const gente = []

try {
  const extrano = cliente()
  const sin = await extrano.rpc('estado')
  di(!!sin.error, 'Sin sesión no se puede llamar al juego', sin.error?.message)
  const ana = await persona('Ana'), beto = await persona('Beto'), zoe = await persona('Zoe')
  gente.push(ana, beto, zoe)
  for (const t of ['grupos', 'miembros', 'monedas', 'fotos']) {
    const a = await zoe.s.schema('juego').from(t).select('*').limit(1), b = await zoe.s.from(t).select('*').limit(1)
    di(!!a.error && !!b.error, `La tabla ${t} no se puede leer directo`)
  }
  const interna = await zoe.s.rpc('paga', { m: randomUUID(), n: 999, por: 'x' })
  di(!!interna.error, 'Las funciones internas no se pueden llamar')

  const { codigo, llave } = await ana.llama('crear_grupo', { grupo: 'Prueba', datos: { nombre: 'Ana', frenos: ['suelto'], metas: [meta] } })
  await beto.llama('entrar', { codigo_: codigo, datos: { nombre: 'Beto', frenos: [], metas: [meta] } })
  await zoe.llama('crear_grupo', { grupo: 'Otro', datos: { nombre: 'Zoe', frenos: [], metas: [meta] } })
  for (const p of gente) await p.pone()
  di(ana.grupo === beto.grupo && zoe.grupo !== ana.grupo, 'Crear grupo y entrar con código')

  const mia = (await ana.llama('estado')).gente.find((g) => g.id === ana.id).metas[0].id
  const ruta = `${ana.carpeta}/${randomUUID()}.jpg`
  const registra = () => ana.llama('subir_foto', { tipo_: 'meta', ref_: mia, archivo_: ruta })
  di(/no llegó completa/.test(await falla(registra) ?? ''), 'No se registra una foto que no está en el almacén')
  const sube = await fotos(ana).upload(ruta, FOTO, { contentType: 'image/jpeg' })
  di(!sube.error, 'Ana sube su foto', sube.error?.message)
  const f = await registra()

  const ajena = await fotos(zoe).upload(`${ana.carpeta}/${randomUUID()}.jpg`, FOTO, { contentType: 'image/jpeg' })
  di(!!ajena.error, 'Alguien de fuera no sube en la carpeta de Ana')
  const enBeto = await fotos(ana).upload(`${beto.carpeta}/${randomUUID()}.jpg`, FOTO, { contentType: 'image/jpeg' })
  di(!!enBeto.error, 'Ana no sube en la carpeta de Beto')
  const texto = await fotos(ana).upload(`${ana.carpeta}/${randomUUID()}.jpg`, new Blob(['hola'], { type: 'text/html' }), { contentType: 'text/html' })
  di(!!texto.error, 'El almacén solo acepta JPEG')

  const liga = await fotos(beto).createSignedUrl(ruta, 60)
  const ve = liga.data ? await fetch(liga.data.signedUrl) : null
  di(ve?.status === 200, 'Beto ve la foto de Ana')
  const espia = await fotos(zoe).createSignedUrl(ruta, 60), lista = await fotos(zoe).list(ana.carpeta)
  di(!!espia.error && !lista.data?.length, 'Alguien de fuera no la ve ni sabe que existe')
  const publica = await fetch(`${URL_}/storage/v1/object/public/fotos/${ruta}`)
  di(publica.status >= 400, 'La foto no tiene dirección pública', String(publica.status))

  const valida = (p) => p.llama('validar', { foto_: f, vale_: true, estampa_: 'libro', x_: 70, y_: 30, peso_ok_: null })
  di(/alguien más/.test(await falla(() => valida(ana)) ?? ''), 'Ana no valida la suya')
  di(/ya no está/.test(await falla(() => valida(zoe)) ?? ''), 'Alguien de fuera no la valida')
  await valida(beto)
  const t0 = Date.now(), e = await ana.llama('estado'), tardo = Date.now() - t0
  di(e.monedas === 50 && e.gente.find((g) => g.id === ana.id).metas[0].racha === 1, 'Beto la valida: 50 monedas y racha en 1')
  console.log(`      estado() tardó ${tardo} ms`)

  await fotos(beto).remove([ruta])
  di((await fotos(ana).list(ana.carpeta)).data?.length === 1, 'Beto no puede borrar la foto de Ana')
  const quita = await fotos(ana).remove([ruta])
  await ana.llama('borrar_foto', { foto_: f })
  di(quita.data?.length === 1 && !(await fotos(ana).list(ana.carpeta)).data?.length, 'Ana la borra y ya no está guardada')
  di((await ana.llama('estado')).monedas === 50, 'Lo ganado se queda')

  const otro = await persona('Ana en otro celular')
  await otro.llama('recuperar', { llave_: llave })
  di((await otro.llama('estado')).yo === ana.id, 'Con la llave se entra desde otro celular')
  await otro.llama('nueva_llave')
  di((await ana.llama('estado')) === null, 'Sacar otra llave cierra el celular anterior')
  gente[0] = Object.assign(otro, { carpeta: ana.carpeta })
} catch (x) { mal++; console.log('MAL   Se detuvo:', x.message) } finally {
  for (const p of gente) {
    if (p.carpeta) { const { data } = await fotos(p).list(p.carpeta); if (data?.length) await fotos(p).remove(data.map((d) => `${p.carpeta}/${d.name}`)) }
    await p.llama('borrarme').catch(() => {})
  }
}
console.log(mal ? `\n${mal} mal` : '\nTodo bien')
process.exit(mal ? 1 : 0)
