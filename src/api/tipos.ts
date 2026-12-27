// Lo que regresa la función estado() de la base. Si cambia allá, cambia aquí.
export type Bicho = 'guitarra' | 'lapiz' | 'pesa' | 'reloj' | 'libro'
export type Carta = 'salvar' | 'pausar' | 'extra' | 'robo' | 'peso' | 'mordida'
export type Tipo = 'constancia' | 'largo'
export type Freno = 'tiempo' | 'olvido' | 'suelto' | 'perfecto' | 'solo'
/** 'AAAA-MM-DD', siempre en hora de México */
export type Dia = string

export interface Semana { lunes: Dia; dias: number; chica: string | null; puesta: boolean; estado: 'abierta' | 'cumplida' | 'salvada' | 'perdida' }
export interface Meta {
  id: string; tipo: Tipo; titulo: string; mes: string | null; hoy: number | null; etapa: 'cero' | 'empece' | 'deje' | null
  confianza: number; prueba: string; racha: number; mejor: number; semanas: Semana[]
  /** El día pasado que mi próxima foto va a cubrir, y hasta cuándo se puede. Solo en mis metas */ abierto: { dia: Dia; hasta: string } | null
}
export interface Persona {
  id: string; nombre: string; color: number; avatar: string | null; frenos: Freno[]
  /** Acaba de regresar: no se le puede atacar */ protegido: boolean
  /** Ya le tocó un golpe esta semana */ golpeado: boolean
  /** Días sin subir foto de su meta */ sin_subir: number
  metas: Meta[]
}
export interface Foto {
  id: string; de: string; meta: string | null; tipo: 'meta' | 'rescate' | 'reto' | 'relax'; /** id del rescate o del reto */ ref: string | null
  dia: Dia; archivo: string | null; estado: 'espera' | 'vale' | 'otra'; quien: string | null; estampa: Bicho | null
  /** Posición de la estampa, en porcentaje */ x: number | null; y: number | null
  peso: string | null; peso_ok: boolean | null; creado: string
}
export interface Paquete { id: string; motivo: 'plan' | 'regreso' | 'compra'; lunes: Dia; carta: Carta | null; abierto: boolean }
export interface Golpe { id: string; de: string; para: string; carta: 'robo' | 'peso' | 'mordida'; /** peso: lo que tiene que hacer. robo: la carta robada */ texto: string | null; activo: boolean; creado: string }
export interface Rescate {
  id: string; de: string; meta: string; lunes: Dia; dia: Dia; vota_hasta: string; /** Cuándo se pierde si no se resuelve */ hasta: string
  estado: 'votando' | 'oferta' | 'aceptado' | 'prueba' | 'solo_carta' | 'salvado' | 'perdido'
  condicion: string | null; racha: number; propuestas: { id: string; de: string; texto: string; votos: string[] }[]
}
export interface Reto { id: string; de: string; para: string; texto: string; vence: Dia; monedas: number; estado: 'lanzado' | 'aceptado' | 'prueba' | 'ganado' | 'rajado' | 'vencido'; creado: string; cerrado: string | null }
export interface Recado { id: string; de: string; texto: string; visto: boolean; creado: string }
export interface Comun {
  id: string; titulo: string; de: string | null; estado: 'propuesta' | 'activa' | 'rota'; dias: number; vidas: number; limpios: number
  /** Quién entró, o quién votó por ella si es propuesta */ gente: string[]
  desde_manana: boolean; /** Entraron hoy: contestan desde mañana */ empiezan_manana: string[]
  /** Cuántos han contestado hoy */ cuantos: number; /** Lo que yo dije hoy */ mia: boolean | null; cayo_alguien: boolean
}
export interface Cierre {
  mes: number; desde: Dia; hasta: Dia; mi_voto: { para: string; carta: Carta } | null; votaron: number
  gano: { quien: string; carta: Carta; votos: number } | null
  mi_ayuda: { para: string; como: 'lunes' | 'chica' | 'carta'; texto: string | null } | null
  para_mi: { de: string; como: 'lunes' | 'chica' | 'carta'; texto: string | null }[]
}
export interface Estado {
  hoy: Dia; ahora: string; /** Lunes de esta semana */ lunes: Dia; yo: string
  grupo: { id: string; nombre: string; codigo: string; inicio: Dia; /** 1 a 4 */ semana: number; mes: number }
  monedas: number; gente: Persona[]; fotos: Foto[]
  /** Cuántas tengo listas de cada una */ cartas: Partial<Record<Carta, number>>
  /** Las que ya descubrí */ vistas: Carta[]
  paquetes: Paquete[]; paquetes_grupo: { de: string; motivo: 'plan' | 'regreso'; lunes: Dia }[]
  /** Usé Tiempo extra hoy */ extra: boolean
  /** Votos para sacar a alguien. Nunca trae los que hay contra mí */ fuera: { para: string; votos: number; mio: boolean }[]
  golpes: Golpe[]; rescates: Rescate[]; retos: Reto[]; recados: Recado[]; comunes: Comun[]; cierre: Cierre | null
}

export interface DatosMeta { tipo: Tipo; titulo: string; mes?: string; hoy?: number; etapa?: 'cero' | 'empece' | 'deje'; confianza: number; prueba: string; dias?: number; chica?: string }
export interface DatosPersona { nombre: string; frenos: Freno[]; metas: DatosMeta[] }

/** Las acciones. Cada una es una función de la base; el nombre y los argumentos son los mismos. */
export interface Acciones {
  crear_grupo: [{ grupo: string; datos: DatosPersona }, { codigo: string; llave: string }]
  invitacion: [{ codigo_: string }, { grupo: string; gente: { nombre: string; color: number }[] } | null]
  entrar: [{ codigo_: string; datos: DatosPersona }, { llave: string }]
  recuperar: [{ llave_: string }, void]
  nueva_llave: [Record<string, never>, string]
  poner_avatar: [{ archivo_: string | null }, void]
  guardar_meta: [{ datos: DatosMeta }, void]
  poner_semana: [{ meta_: string; lunes_: Dia; dias_: number | null; chica_: string | null }, void]
  subir_foto: [{ tipo_: Foto['tipo']; ref_: string | null; archivo_: string }, string]
  validar: [{ foto_: string; vale_: boolean; estampa_: Bicho | null; x_: number | null; y_: number | null; peso_ok_: boolean | null }, void]
  borrar_foto: [{ foto_: string }, string | null]
  proponer: [{ rescate_: string; texto_: string }, void]
  votar: [{ propuesta_: string }, void]
  responder_rescate: [{ rescate_: string; acepta: boolean }, void]
  abrir_paquete: [{ paquete_: string }, Carta]
  comprar_paquete: [Record<string, never>, string]
  /** Regresa la carta robada si fue Ratero. texto_: en 'peso' lo que tiene que hacer; en 'salvar' el id del rescate */
  usar_carta: [{ carta_: Carta; a_quien: string | null; texto_: string | null }, Carta | null]
  retar: [{ a_quien: string; texto_: string; vence_: Dia; monedas_: number }, void]
  responder_reto: [{ reto_: string; acepta: boolean }, void]
  mandar_recado: [{ a_quien: string; texto_: string }, void]
  ver_recados: [Record<string, never>, void]
  proponer_comun: [{ titulo_: string }, void]
  entrar_comun: [{ comun_: string }, void]
  salir_comun: [{ comun_: string }, void]
  responder_comun: [{ comun_: string; cumplio_: boolean }, void]
  reiniciar_comun: [{ comun_: string }, void]
  votar_mes: [{ a_quien: string; carta_: Carta }, void]
  ayudar: [{ a_quien: string; como_: 'lunes' | 'chica' | 'carta'; texto_: string | null }, void]
  cambiar_codigo: [Record<string, never>, string]
  /** true si con mi voto ya salió */
  sacar: [{ a_quien: string; quiero: boolean }, boolean]
  borrarme: [Record<string, never>, void]
}
export type Accion = keyof Acciones
