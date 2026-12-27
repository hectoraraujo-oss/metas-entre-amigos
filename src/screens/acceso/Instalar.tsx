import { limpia, ligaDe } from './compartir'
import { navegadorInterno } from './aparato'
import { BotonCopiar, Clave } from './campos'

export type Destino = 'entrar' | 'crear' | 'recuperar'
const LUEGO: Record<Destino, string> = {
  entrar: 'Ahí te va a pedir este código.',
  crear: 'Ahí creas tu grupo.',
  recuperar: 'Ahí pones tu llave.',
}

/** Solo en iPhone, antes de registrarse: lo que se guarda en Safari no pasa a la app de la pantalla de inicio. */
export function Instalar({ destino, codigo, alSeguir }: { destino: Destino; codigo: string; alSeguir: () => void }) {
  const cod = destino === 'entrar' ? limpia(codigo) : ''
  const pasos: [string, string][] = navegadorInterno
    ? [['Copia la liga', 'Con el botón de abajo.'], ['Abre Safari', 'Pégala arriba, donde va la dirección.'], ['Sigue los pasos', 'Ahí te decimos cómo dejarla en tu pantalla de inicio.']]
    : [['Toca Compartir', 'Es el cuadro con una flecha hacia arriba. Si no lo ves, busca en el menú de los tres puntos.'], ['Elige Agregar a inicio', 'Baja en la lista hasta encontrarlo. Si no sale, abre esta liga en Safari.'], ['Ábrela desde tu pantalla de inicio', LUEGO[destino]]]
  return <section className="step in">
    <div className="body">
      <h1 tabIndex={-1}>{navegadorInterno ? 'Ábrela en Safari' : 'Primero ponla en tu inicio'}</h1>
      <p className="sub intro">{navegadorInterno ? 'Estás dentro de otra app y desde aquí no se puede instalar.' : 'En iPhone la app instalada empieza de cero. Si te registras aquí, allá te toca entrar otra vez.'}</p>
      <ol className="pasos3">{pasos.map(([t, x], i) => <li key={t}><b aria-hidden="true">{i + 1}</b><div><h2>{t}</h2><p>{x}</p></div></li>)}</ol>
      {cod && <div className="tarjeta"><p className="l centro">Código del grupo</p><Clave valor={cod} />{!navegadorInterno && <BotonCopiar texto={cod}>Copiar código</BotonCopiar>}</div>}
    </div>
    <div className="end">
      {navegadorInterno && <BotonCopiar clase="btn" texto={ligaDe(cod)}>Copiar la liga</BotonCopiar>}
      <button type="button" className="link" onClick={alSeguir}>Seguir en el navegador</button>
    </div>
  </section>
}
