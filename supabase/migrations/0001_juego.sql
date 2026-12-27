-- Metas entre amigos. Reglas del juego.
-- Las tablas viven en el esquema "juego", que la API no expone. La app solo usa las funciones de "public".
create schema if not exists juego;
revoke all on schema juego from public;

-- ============ Tablas ============
create table juego.reloj (uno boolean primary key default true check (uno), ajuste interval not null default '0');
insert into juego.reloj default values;

create table juego.grupos (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  nombre text not null check (length(nombre) between 1 and 40),
  inicio date not null,
  creado timestamptz not null default now()
);

create table juego.miembros (
  id uuid primary key default gen_random_uuid(),
  grupo uuid not null references juego.grupos on delete cascade,
  nombre text not null check (length(nombre) between 1 and 20),
  color int not null check (color between 0 and 11),
  avatar text,
  frenos text[] not null default '{}',
  llave text not null unique,
  regreso date,
  creado timestamptz not null default now(),
  unique (grupo, color)
);
create unique index miembros_nombre on juego.miembros (grupo, lower(nombre));

create table juego.aparatos (uid uuid primary key, miembro uuid not null references juego.miembros on delete cascade);

create table juego.metas (
  id uuid primary key default gen_random_uuid(),
  miembro uuid not null references juego.miembros on delete cascade,
  tipo text not null check (tipo in ('constancia', 'largo')),
  titulo text not null check (length(titulo) between 1 and 70),
  mes text check (length(mes) <= 70),
  hoy int check (hoy between 0 and 7),
  etapa text check (etapa in ('cero', 'empece', 'deje')),
  confianza int not null check (confianza between 1 and 10),
  prueba text not null check (length(prueba) between 1 and 50),
  racha int not null default 0,
  mejor int not null default 0,
  creado timestamptz not null default now(),
  unique (miembro, tipo)
);

create table juego.semanas (
  meta uuid not null references juego.metas on delete cascade,
  lunes date not null,
  dias int not null check (dias between 1 and 7),
  chica text check (length(chica) <= 70),
  puesta boolean not null default false,
  estado text not null default 'abierta' check (estado in ('abierta', 'cumplida', 'salvada', 'perdida')),
  primary key (meta, lunes)
);

create table juego.fotos (
  id uuid primary key default gen_random_uuid(),
  grupo uuid not null references juego.grupos on delete cascade,
  miembro uuid not null references juego.miembros on delete cascade,
  meta uuid references juego.metas on delete cascade,
  tipo text not null check (tipo in ('meta', 'rescate', 'reto', 'relax')),
  ref uuid,
  dia date not null,
  archivo text,
  estado text not null default 'espera' check (estado in ('espera', 'vale', 'otra')),
  quien uuid references juego.miembros on delete set null,
  estampa text, ex real, ey real,
  peso text, peso_ok boolean,
  creado timestamptz not null,
  resuelta timestamptz
);
create unique index un_archivo on juego.fotos (archivo);
create index fotos_grupo on juego.fotos (grupo, dia desc);
create unique index una_al_dia on juego.fotos (meta, dia) where tipo = 'meta' and estado <> 'otra';
create unique index un_relax on juego.fotos (miembro, dia) where tipo = 'relax';

create table juego.monedas (
  id bigint generated always as identity primary key,
  miembro uuid not null references juego.miembros on delete cascade,
  cuantas int not null,
  motivo text not null,
  creado timestamptz not null
);
create index monedas_miembro on juego.monedas (miembro);

create table juego.cartas (
  id uuid primary key default gen_random_uuid(),
  miembro uuid not null references juego.miembros on delete cascade,
  carta text not null check (carta in ('salvar', 'pausar', 'extra', 'robo', 'peso', 'mordida')),
  usada timestamptz
);
create table juego.vistas (miembro uuid references juego.miembros on delete cascade, carta text, primary key (miembro, carta));

create table juego.paquetes (
  id uuid primary key default gen_random_uuid(),
  miembro uuid not null references juego.miembros on delete cascade,
  motivo text not null check (motivo in ('plan', 'regreso', 'compra')),
  lunes date not null,
  carta text,
  abierto timestamptz
);
create unique index un_paquete on juego.paquetes (miembro, motivo, lunes);

create table juego.extras (miembro uuid references juego.miembros on delete cascade, dia date, primary key (miembro, dia));

create table juego.golpes (
  id uuid primary key default gen_random_uuid(),
  grupo uuid not null references juego.grupos on delete cascade,
  de uuid not null references juego.miembros on delete cascade,
  para uuid not null references juego.miembros on delete cascade,
  carta text not null check (carta in ('robo', 'peso', 'mordida')),
  texto text,
  lunes date not null,
  activo boolean not null,
  creado timestamptz not null,
  unique (para, lunes)
);

create table juego.rescates (
  id uuid primary key default gen_random_uuid(),
  grupo uuid not null references juego.grupos on delete cascade,
  miembro uuid not null references juego.miembros on delete cascade,
  meta uuid not null references juego.metas on delete cascade,
  lunes date not null,
  dia date not null,
  vota_hasta timestamptz not null,
  estado text not null check (estado in ('votando', 'oferta', 'aceptado', 'prueba', 'solo_carta', 'salvado', 'perdido')),
  condicion text,
  -- Aceptó la condición: gasta el rescate del mes. La carta Salvar racha lo devuelve.
  aceptado boolean not null default false,
  -- Si le piden otra prueba, tiene hasta el mediodía siguiente.
  gracia timestamptz,
  racha int not null,
  unique (meta, lunes)
);
create table juego.propuestas (
  id uuid primary key default gen_random_uuid(),
  rescate uuid not null references juego.rescates on delete cascade,
  de uuid not null references juego.miembros on delete cascade,
  texto text not null check (length(texto) between 3 and 70),
  creado timestamptz not null,
  unique (rescate, de)
);
create table juego.votos (
  rescate uuid references juego.rescates on delete cascade,
  de uuid references juego.miembros on delete cascade,
  propuesta uuid not null references juego.propuestas on delete cascade,
  primary key (rescate, de)
);

create table juego.retos (
  id uuid primary key default gen_random_uuid(),
  grupo uuid not null references juego.grupos on delete cascade,
  de uuid not null references juego.miembros on delete cascade,
  para uuid not null references juego.miembros on delete cascade,
  texto text not null check (length(texto) between 3 and 60),
  vence date not null,
  monedas int not null check (monedas >= 50 and monedas % 50 = 0),
  estado text not null default 'lanzado' check (estado in ('lanzado', 'aceptado', 'prueba', 'ganado', 'rajado', 'vencido')),
  creado timestamptz not null,
  cerrado timestamptz,
  check (de <> para)
);

create table juego.recados (
  id uuid primary key default gen_random_uuid(),
  de uuid not null references juego.miembros on delete cascade,
  para uuid not null references juego.miembros on delete cascade,
  texto text not null check (length(texto) between 1 and 200),
  visto boolean not null default false,
  creado timestamptz not null
);

create table juego.comunes (
  id uuid primary key default gen_random_uuid(),
  grupo uuid not null references juego.grupos on delete cascade,
  titulo text not null check (length(titulo) between 3 and 40),
  de uuid references juego.miembros on delete set null,
  estado text not null default 'propuesta' check (estado in ('propuesta', 'activa', 'rota')),
  dias int not null default 0,
  vidas int not null default 3,
  limpios int not null default 0,
  mes int not null default 0,
  -- Último día en que alguien cayó. Se guarda sin nombre.
  cayo date,
  creado timestamptz not null
);
create unique index una_comun on juego.comunes (grupo) where estado = 'activa';
create table juego.comun_gente (comun uuid references juego.comunes on delete cascade, miembro uuid references juego.miembros on delete cascade, desde date not null, primary key (comun, miembro));
create table juego.comun_dias (comun uuid references juego.comunes on delete cascade, miembro uuid references juego.miembros on delete cascade, dia date, cumplio boolean not null, primary key (comun, miembro, dia));
create table juego.comun_suma (comun uuid references juego.comunes on delete cascade, dia date, primary key (comun, dia));

create table juego.mes_votos (grupo uuid references juego.grupos on delete cascade, mes int, de uuid references juego.miembros on delete cascade, para uuid not null references juego.miembros on delete cascade, carta text not null check (carta in ('salvar', 'pausar', 'extra', 'robo', 'peso', 'mordida')), primary key (grupo, mes, de));
create table juego.mes_gana (grupo uuid references juego.grupos on delete cascade, mes int, miembro uuid references juego.miembros on delete cascade, carta text not null, votos int not null, primary key (grupo, mes));
create table juego.mes_ayuda (grupo uuid references juego.grupos on delete cascade, mes int, de uuid references juego.miembros on delete cascade, para uuid not null references juego.miembros on delete cascade, como text not null check (como in ('lunes', 'chica', 'carta')), texto text check (length(texto) <= 200), primary key (grupo, mes, de));

create table juego.fuera (de uuid references juego.miembros on delete cascade, para uuid references juego.miembros on delete cascade, creado timestamptz not null, primary key (de, para));

-- Nadie entra directo a las tablas.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'juego' loop
    execute format('alter table juego.%I enable row level security', t);
    execute format('revoke all on juego.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- ============ Ayudantes ============
create function juego.ahora() returns timestamptz language sql stable set search_path = juego, pg_temp as $$ select now() + ajuste from reloj $$;
create function juego.hoy() returns date language sql stable set search_path = juego, pg_temp as $$ select (juego.ahora() at time zone 'America/Mexico_City')::date $$;
create function juego.lunes(d date) returns date language sql immutable as $$ select d - (extract(isodow from d)::int - 1) $$;
create function juego.a_las(d date, h int) returns timestamptz language sql stable as $$ select (d + make_interval(hours => h)) at time zone 'America/Mexico_City' $$;
create function juego.mes_de(g uuid, d date) returns int language sql stable set search_path = juego, pg_temp as $$ select greatest(0, (juego.lunes(d) - inicio) / 28) from grupos where id = g $$;
create function juego.saldo(m uuid) returns int language sql stable set search_path = juego, pg_temp as $$ select coalesce(sum(cuantas), 0)::int from monedas where miembro = m $$;
create function juego.hash(t text) returns text language sql immutable as $$ select encode(sha256(convert_to(upper(regexp_replace(t, '[^A-Za-z0-9]', '', 'g')), 'UTF8')), 'hex') $$;
create function juego.codigo(n int) returns text language plpgsql volatile as $$
declare abc text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; r text := ''; b bytea; i int := 0; begin
  while length(r) < n loop
    b := uuid_send(gen_random_uuid());
    -- Bytes 0 a 5 y 10 a 15: los demás traen la marca de versión del uuid. 248 = 31 * 8, para no sesgar.
    for i in 0..15 loop
      if i not in (6, 7, 8, 9) and get_byte(b, i) < 248 and length(r) < n then r := r || substr(abc, get_byte(b, i) % 31 + 1, 1); end if;
    end loop;
  end loop;
  return r;
end $$;
create function juego.no(msg text) returns void language plpgsql as $$ begin raise exception '%', msg using errcode = 'P0001'; end $$;

create function juego.paga(m uuid, n int, por text) returns void language sql set search_path = juego, pg_temp as
$$ insert into monedas (miembro, cuantas, motivo, creado) values (m, n, por, juego.ahora()) $$;

create function juego.da_carta(m uuid, c text) returns void language plpgsql set search_path = juego, pg_temp as $$ begin
  insert into cartas (miembro, carta) values (m, c);
  insert into vistas values (m, c) on conflict do nothing;
end $$;

create function juego.dia_mx(t timestamptz) returns date language sql stable as $$ select (t at time zone 'America/Mexico_City')::date $$;
-- Para comparar nombres: sin letras invisibles, sin acentos raros y sin espacios dobles.
create function juego.pelon(t text) returns text language sql immutable as $$
  select lower(trim(regexp_replace(regexp_replace(normalize(coalesce(t, ''), NFKC), '[\u0001-\u001F\u007F-\u009F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180E\u200B-\u200F\u2028-\u202E\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0]', '', 'g'), '\s+', ' ', 'g')))
$$;
create function juego.ruta_mia(a text, m juego.miembros) returns boolean language sql immutable as $$
  select coalesce(a ~ ('^' || m.grupo || '/' || m.id || '/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$'), false)
$$;
-- ¿La foto de verdad está guardada? En las pruebas no hay almacén y se da por buena.
create function juego.hay_archivo(a text) returns boolean language plpgsql stable set search_path = juego, pg_temp as $$
declare r boolean; begin
  if a is null then return false; end if;
  if to_regclass('storage.objects') is null then return true; end if;
  execute 'select exists (select 1 from storage.objects where bucket_id = ''fotos'' and name = $1)' into r using a;
  return r;
exception when insufficient_privilege then return true;
end $$;

-- Quién llama. Bloquea al grupo para que dos toques al mismo tiempo no se pisen, y pone el juego al día.
create function juego.yo() returns juego.miembros language plpgsql set search_path = juego, pg_temp as $$
declare m miembros; begin
  select x.* into m from miembros x join aparatos a on a.miembro = x.id where a.uid = auth.uid();
  if m.id is null then perform juego.no('Todavía no estás en un grupo.'); end if;
  perform pg_advisory_xact_lock(hashtextextended(m.grupo::text, 0));
  perform juego.al_dia(m.grupo);
  select * into m from miembros where id = m.id;
  return m;
end $$;

create function juego.colega(yo juego.miembros, otro uuid) returns juego.miembros language plpgsql set search_path = juego, pg_temp as $$
declare o miembros; begin
  select * into o from miembros where id = otro and grupo = yo.grupo;
  if o.id is null or o.id = yo.id then perform juego.no('Escoge a alguien más de tu grupo.'); end if;
  return o;
end $$;

-- ============ Motor ============
create function juego.revisa_semana(me uuid, lu date) returns void language plpgsql set search_path = juego, pg_temp as $$
declare s semanas; n int; quien uuid; begin
  select * into s from semanas where meta = me and lunes = lu;
  if s.estado <> 'abierta' then return; end if;
  select count(*) into n from fotos where meta = me and tipo = 'meta' and estado = 'vale' and dia between lu and lu + 6;
  if n < s.dias then return; end if;
  update semanas set estado = 'cumplida' where meta = me and lunes = lu;
  select miembro into quien from metas where id = me;
  if not exists (select 1 from metas x left join semanas y on y.meta = x.id and y.lunes = lu
                 where x.miembro = quien and juego.lunes((x.creado at time zone 'America/Mexico_City')::date) <= lu and coalesce(y.estado, '') <> 'cumplida') then
    insert into paquetes (miembro, motivo, lunes) values (quien, 'plan', lu) on conflict do nothing;
  end if;
end $$;

-- Una foto rechazada se puede reponer hasta el mediodía del día siguiente a que la rechazaron.
create function juego.viva(f juego.fotos) returns boolean language sql stable set search_path = juego, pg_temp as $$
  select f.estado <> 'otra' or juego.ahora() < juego.a_las(juego.dia_mx(f.resuelta) + 1, 12)
$$;
-- El día pasado que esta meta todavía puede cubrir: por una foto rechazada o por Tiempo extra.
create function juego.dia_abierto(me uuid) returns table (dia date, hasta timestamptz) language sql stable set search_path = juego, pg_temp as $$
  select q.dia, q.hasta from metas m cross join lateral (
    select f.dia, juego.a_las(juego.dia_mx(max(f.resuelta)) + 1, 12) hasta from fotos f where f.meta = m.id and f.tipo = 'meta' and f.estado = 'otra' and f.dia < juego.hoy() group by f.dia
    union all select x.dia, juego.a_las(juego.hoy(), 12) from extras x where x.miembro = m.miembro and x.dia = juego.hoy() - 1) q
  where m.id = me and juego.ahora() < q.hasta and (m.tipo = 'constancia' or juego.lunes(q.dia) < juego.lunes(juego.hoy()))
    and not exists (select 1 from fotos z where z.meta = m.id and z.tipo = 'meta' and z.estado <> 'otra' and (z.dia = q.dia or (m.tipo = 'largo' and juego.lunes(z.dia) = juego.lunes(q.dia))))
  order by q.dia, q.hasta desc limit 1
$$;
create function juego.regresa_peso(f juego.fotos) returns void language sql set search_path = juego, pg_temp as $$
  update golpes set activo = true where f.peso is not null and id = (select id from golpes where para = f.miembro and carta = 'peso' and texto = f.peso order by creado desc limit 1)
$$;
-- Quien borra una foto que nadie ha validado la retira: no cuenta ni paga.
create function juego.retira(fo uuid) returns void language plpgsql set search_path = juego, pg_temp as $$
declare f fotos; begin
  delete from fotos where id = fo and estado = 'espera' returning * into f;
  if f.id is null then return; end if;
  perform juego.regresa_peso(f);
  if f.tipo = 'rescate' then update rescates set estado = 'aceptado' where id = f.ref and estado = 'prueba'; end if;
  if f.tipo = 'reto' then update retos set estado = 'aceptado' where id = f.ref and estado = 'prueba'; end if;
end $$;
create function juego.uso_rescate(m uuid, g uuid) returns boolean language sql stable set search_path = juego, pg_temp as $$
  select exists (select 1 from rescates q where q.miembro = m and q.aceptado and q.estado in ('aceptado', 'prueba', 'salvado') and juego.mes_de(g, q.dia) = juego.mes_de(g, juego.hoy()))
$$;

create function juego.pierde(re uuid) returns void language plpgsql set search_path = juego, pg_temp as $$
declare r rescates; begin
  update rescates set estado = 'perdido' where id = re returning * into r;
  update semanas set estado = 'perdida' where meta = r.meta and lunes = r.lunes and estado = 'abierta';
  update metas set racha = 0 where id = r.meta;
end $$;

create function juego.salva(re uuid) returns void language plpgsql set search_path = juego, pg_temp as $$
declare r rescates; begin
  update rescates set estado = 'salvado' where id = re returning * into r;
  update semanas set estado = 'salvada' where meta = r.meta and lunes = r.lunes and estado = 'abierta';
end $$;

create function juego.aprueba(fo uuid, por uuid, est text, x real, y real, cumplio boolean) returns void language plpgsql set search_path = juego, pg_temp as $$
declare f fotos; antes date; gana int := 50; gol golpes; re retos; begin
  update fotos set estado = 'vale', quien = por, estampa = est, ex = x, ey = y, peso_ok = case when peso is null then null else coalesce(cumplio, true) end, resuelta = juego.ahora()
    where id = fo and estado = 'espera' returning * into f;
  if f.id is null then return; end if;
  if f.tipo = 'rescate' then perform juego.salva(f.ref); return; end if;
  if f.tipo = 'reto' then
    update retos set estado = 'ganado', cerrado = juego.ahora() where id = f.ref and estado = 'prueba' returning * into re;
    if re.id is not null then perform juego.paga(re.para, re.monedas, 'reto'); end if;
    return;
  end if;
  update metas set racha = racha + 1, mejor = greatest(mejor, racha + 1) where id = f.meta;
  if f.peso_ok is false then gana := 0; end if;
  if gana > 0 then
    select * into gol from golpes where para = f.miembro and carta = 'mordida' and activo order by creado limit 1;
    if gol.id is not null then
      update golpes set activo = false where id = gol.id;
      perform juego.paga(gol.de, gana, 'mordida');
    else
      perform juego.paga(f.miembro, gana, 'foto');
    end if;
  end if;
  select max(dia) into antes from fotos where miembro = f.miembro and tipo = 'meta' and estado = 'vale' and dia < f.dia;
  -- Regresar es haber perdido al menos una semana, no solo subir cada ocho días.
  if antes is not null and f.dia - antes >= 8 and exists (select 1 from semanas s join metas x on x.id = s.meta where x.miembro = f.miembro and s.estado = 'perdida' and s.lunes between juego.lunes(antes) and juego.lunes(f.dia)) then
    update miembros set regreso = f.dia where id = f.miembro;
    insert into paquetes (miembro, motivo, lunes) values (f.miembro, 'regreso', juego.lunes(f.dia)) on conflict do nothing;
  end if;
  perform juego.revisa_semana(f.meta, juego.lunes(f.dia));
end $$;

-- Primer día en que ya no se alcanza la semana. Null si todavía se puede.
create function juego.ya_no_llega(me uuid, lu date) returns date language plpgsql stable set search_path = juego, pg_temp as $$
declare s semanas; m metas; d date; n int; begin
  select * into s from semanas where meta = me and lunes = lu;
  select * into m from metas where id = me;
  if m.tipo = 'largo' then
    if exists (select 1 from fotos f where meta = me and tipo = 'meta' and juego.viva(f) and dia between lu and lu + 6) then return null; end if;
    return lu + 7;
  end if;
  for d in select lu + g from generate_series(1, 7) g loop
    select count(distinct dia) into n from fotos f where meta = me and tipo = 'meta' and juego.viva(f) and dia between lu and d - 1;
    if n + (lu + 7 - d) < s.dias then return d; end if;
  end loop;
  return null;
end $$;

create function juego.al_dia(g uuid) returns void language plpgsql set search_path = juego, pg_temp as $$
declare h date := juego.hoy(); t timestamptz := juego.ahora(); r record; d date; lu date; w semanas; c comunes; n int; k int; v record; gr grupos; begin
  select * into gr from grupos where id = g;
  -- Fotos que nadie contestó en 24 horas cuentan.
  for r in select id, archivo from fotos where grupo = g and estado = 'espera' and creado <= t - interval '24 hours' order by creado loop
    if juego.hay_archivo(r.archivo) then perform juego.aprueba(r.id, null, null, null, null, true); else perform juego.retira(r.id); end if;
  end loop;
  -- Semanas nuevas y rachas en peligro.
  for r in select x.* from metas x join miembros m on m.id = x.miembro where m.grupo = g loop
    loop
      select * into w from semanas where meta = r.id order by lunes desc limit 1;
      exit when w.lunes >= juego.lunes(h);
      insert into semanas (meta, lunes, dias, chica) values (r.id, w.lunes + 7, w.dias, null) on conflict do nothing;
    end loop;
    for w in select * from semanas where meta = r.id and estado = 'abierta' and lunes <= h order by lunes loop
      perform juego.revisa_semana(r.id, w.lunes);
      continue when exists (select 1 from semanas where meta = r.id and lunes = w.lunes and estado <> 'abierta');
      continue when exists (select 1 from rescates where meta = r.id and lunes = w.lunes);
      d := juego.ya_no_llega(r.id, w.lunes);
      continue when d is null or d > h;
      -- Tiempo extra: el día anterior sigue abierto hasta mediodía.
      continue when d = h and t < juego.a_las(h, 12) and exists (select 1 from extras where miembro = r.miembro and dia = h - 1);
      -- Si ya se cayó también la semana que sigue, no hay qué rescatar.
      if (select racha from metas where id = r.id) = 0 or w.lunes < juego.lunes(h) - 7 or (w.lunes < juego.lunes(h) and juego.ya_no_llega(r.id, w.lunes + 7) <= h) then
        update semanas set estado = 'perdida' where meta = r.id and lunes = w.lunes;
        update metas set racha = 0 where id = r.id;
      else
        insert into rescates (grupo, miembro, meta, lunes, dia, vota_hasta, estado, racha)
        select g, r.miembro, r.id, w.lunes, h,
          least(greatest(juego.a_las(h, 12), t + interval '3 hours'), juego.a_las(h, 21)),
          case when juego.uso_rescate(r.miembro, g) then 'solo_carta' else 'votando' end,
          (select racha from metas where id = r.id);
      end if;
    end loop;
  end loop;
  for r in select * from rescates where grupo = g and estado in ('votando', 'oferta', 'aceptado', 'solo_carta') loop
    if t >= coalesce(r.gracia, juego.a_las(r.dia + 1, 0)) then perform juego.pierde(r.id); continue; end if;
    if r.estado = 'votando' then
      select count(*) into n from miembros where grupo = g and id <> r.miembro;
      select count(*) into k from votos where rescate = r.id;
      if t >= r.vota_hasta or (n > 0 and k >= n) then perform juego.cierra_voto(r.id); end if;
    end if;
  end loop;
  -- Retos vencidos: regresan las monedas.
  for r in update retos set estado = 'vencido', cerrado = t where grupo = g and estado in ('lanzado', 'aceptado') and vence < h returning * loop
    perform juego.paga(r.de, r.monedas, 'reto_regresa');
  end loop;
  -- Racha de todos. Arranca con tres: entre dos siempre se sabría quién cayó.
  k := juego.mes_de(g, h);
  update comunes set vidas = 3, mes = k where grupo = g and estado = 'activa' and mes < k;
  if not exists (select 1 from comunes where grupo = g and estado = 'activa') then
    select x.* into c from comunes x join comun_gente p on p.comun = x.id where x.grupo = g and x.estado = 'propuesta' and juego.lunes((x.creado at time zone 'America/Mexico_City')::date) < juego.lunes(h)
      group by x.id having count(*) >= 3 order by count(*) desc, min(x.creado) limit 1;
    if c.id is not null then
      update comunes set estado = 'activa', mes = k where id = c.id;
      update comun_gente set desde = h where comun = c.id;
    end if;
  end if;
  -- Mejor del mes: cuando votan todos, o desde el tercer día si ya hay dos votos.
  n := (juego.lunes(h) - gr.inicio) / 28 - 1;
  if n >= 0 and not exists (select 1 from mes_gana where grupo = g and mes = n) then
    select count(*) into k from mes_votos where grupo = g and mes = n;
    if (k >= 2 and h >= gr.inicio + (n + 1) * 28 + 3) or k >= (select count(*) from miembros where grupo = g) then
      select para, count(*)::int c into v from mes_votos where grupo = g and mes = n group by para order by count(*) desc, (select sum(confianza) from metas where miembro = para), para limit 1;
      if v.para is not null then
        insert into mes_gana select g, n, v.para, x.carta, v.c from (select carta from mes_votos where grupo = g and mes = n and para = v.para group by carta order by count(*) desc, carta limit 1) x;
        perform juego.da_carta(v.para, (select carta from mes_gana where grupo = g and mes = n));
      end if;
    end if;
  end if;
end $$;

create function juego.cierra_voto(re uuid) returns void language plpgsql set search_path = juego, pg_temp as $$
declare t text; begin
  select p.texto into t from propuestas p left join votos v on v.propuesta = p.id where p.rescate = re group by p.id order by count(v.de) desc, p.creado limit 1;
  update rescates set estado = 'oferta', condicion = coalesce(t, 'Dedícale 20 minutos a tu meta hoy') where id = re;
end $$;

-- ============ Entrar ============
create function juego.crea_meta(m uuid, j jsonb) returns void language plpgsql set search_path = juego, pg_temp as $$
declare id_ uuid; h date := juego.hoy(); quedan int := 8 - extract(isodow from juego.hoy())::int; ti text := j->>'tipo'; d int; begin
  if ti not in ('constancia', 'largo') then perform juego.no('Falta el tipo de meta.'); end if;
  if ti = 'largo' and (coalesce(trim(j->>'mes'), '') = '' or coalesce(trim(j->>'chica'), '') = '') then perform juego.no('Falta hasta dónde llegas este mes o esta semana.'); end if;
  if ti = 'constancia' and coalesce((j->>'dias')::int, 0) not between 1 and 7 then perform juego.no('Pon entre 1 y 7 días.'); end if;
  insert into metas (miembro, tipo, titulo, mes, hoy, etapa, confianza, prueba, creado)
    values (m, ti, trim(j->>'titulo'), nullif(trim(j->>'mes'), ''), (j->>'hoy')::int, j->>'etapa', (j->>'confianza')::int, trim(j->>'prueba'), juego.ahora()) returning id into id_;
  d := case when ti = 'largo' then 1 else (j->>'dias')::int end;
  -- La primera semana solo pide los días que quedan. Desde el lunes va completa.
  insert into semanas (meta, lunes, dias, chica, puesta) values (id_, juego.lunes(h), least(d, quedan), nullif(trim(j->>'chica'), ''), true);
  if d > quedan then insert into semanas (meta, lunes, dias) values (id_, juego.lunes(h) + 7, d); end if;
end $$;

create function juego.mete(g uuid, j jsonb) returns text language plpgsql set search_path = juego, pg_temp as $$
declare m uuid; c int; ll text := juego.codigo(12); x jsonb; begin
  if auth.uid() is null then perform juego.no('Falta sesión.'); end if;
  if exists (select 1 from aparatos where uid = auth.uid()) then perform juego.no('Ya estás en un grupo.'); end if;
  perform pg_advisory_xact_lock(hashtextextended(g::text, 0));
  select min(n) into c from generate_series(0, 11) n where not exists (select 1 from miembros where grupo = g and color = n);
  if c is null then perform juego.no('El grupo ya tiene 12 personas.'); end if;
  if juego.pelon(j->>'nombre') = '' then perform juego.no('Falta tu nombre.'); end if;
  if exists (select 1 from miembros where grupo = g and juego.pelon(nombre) = juego.pelon(j->>'nombre')) then perform juego.no('Ya hay alguien con ese nombre en el grupo.'); end if;
  if jsonb_typeof(j->'metas') is distinct from 'array' or jsonb_array_length(j->'metas') not between 1 and 2 then perform juego.no('Pon al menos una meta.'); end if;
  insert into miembros (grupo, nombre, color, frenos, llave, creado) values (g, trim(j->>'nombre'), c,
    array(select distinct v from jsonb_array_elements_text(coalesce(j->'frenos', '[]')) v where v in ('tiempo', 'olvido', 'suelto', 'perfecto', 'solo')), juego.hash(ll), juego.ahora()) returning id into m;
  insert into aparatos values (auth.uid(), m);
  for x in select * from jsonb_array_elements(j->'metas') loop perform juego.crea_meta(m, x); end loop;
  return ll;
end $$;

create function public.crear_grupo(grupo text, datos jsonb) returns jsonb language plpgsql security definer set search_path = juego, pg_temp as $$
declare g uuid; c text := juego.codigo(8); ll text; begin
  if coalesce(trim(grupo), '') = '' then perform juego.no('Ponle nombre al grupo.'); end if;
  insert into grupos (codigo, nombre, inicio) values (c, trim(grupo), juego.lunes(juego.hoy())) returning id into g;
  ll := juego.mete(g, datos);
  return jsonb_build_object('codigo', c, 'llave', ll);
end $$;

create function public.invitacion(codigo_ text) returns jsonb language sql stable security definer set search_path = juego, pg_temp as $$
  select jsonb_build_object('grupo', g.nombre, 'gente', (select coalesce(jsonb_agg(jsonb_build_object('nombre', m.nombre, 'color', m.color) order by m.creado), '[]') from miembros m where m.grupo = g.id))
  from grupos g where g.codigo = upper(regexp_replace(codigo_, '[^A-Za-z0-9]', '', 'g'))
$$;

create function public.entrar(codigo_ text, datos jsonb) returns jsonb language plpgsql security definer set search_path = juego, pg_temp as $$
declare g uuid; ll text; begin
  select id into g from grupos where codigo = upper(regexp_replace(codigo_, '[^A-Za-z0-9]', '', 'g'));
  if g is null then perform juego.no('Ese código no existe. Revísalo con quien te invitó.'); end if;
  ll := juego.mete(g, datos);
  return jsonb_build_object('llave', ll);
end $$;

-- Volver a entrar desde otro aparato con tu llave personal.
create function public.recuperar(llave_ text) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m uuid; begin
  if auth.uid() is null then perform juego.no('Falta sesión.'); end if;
  select id into m from miembros where llave = juego.hash(llave_);
  if m is null then perform juego.no('Esa llave no existe.'); end if;
  insert into aparatos values (auth.uid(), m) on conflict (uid) do update set miembro = excluded.miembro;
end $$;

create function public.nueva_llave() returns text language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); ll text := juego.codigo(12); begin
  update miembros set llave = juego.hash(ll) where id = m.id;
  -- Sirve para un celular perdido: los demás aparatos dejan de entrar.
  delete from aparatos where miembro = m.id and uid <> auth.uid();
  return ll;
end $$;

create function public.cambiar_codigo() returns text language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); c text := juego.codigo(8); begin update grupos set codigo = c where id = m.grupo; return c; end $$;

create function juego.quita_miembro(m uuid) returns void language plpgsql set search_path = juego, pg_temp as $$
declare r record; g uuid; begin
  select grupo into g from miembros where id = m;
  -- Las monedas apartadas en retos con esta persona regresan a su dueño.
  for r in select * from retos where para = m and estado in ('lanzado', 'aceptado', 'prueba') loop perform juego.paga(r.de, r.monedas, 'reto_regresa'); end loop;
  perform juego.deja_comun(comun, m) from comun_gente where miembro = m;
  delete from miembros where id = m;
  delete from grupos x where x.id = g and not exists (select 1 from miembros where grupo = x.id);
end $$;

-- Sacar a alguien lo decide más de la mitad de los demás, mínimo dos. El voto dura siete días.
create function public.sacar(a_quien uuid, quiero boolean) returns boolean language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); o miembros; n int; v int; begin
  o := juego.colega(m, a_quien);
  delete from fuera where creado < juego.ahora() - interval '7 days' or (de = m.id and para = o.id);
  if quiero is not true then return false; end if;
  insert into fuera values (m.id, o.id, juego.ahora());
  select count(*) - 1 into n from miembros where grupo = m.grupo;
  select count(*) into v from fuera where para = o.id;
  if v < 2 or v * 2 <= n then return false; end if;
  perform juego.quita_miembro(o.id);
  update grupos set codigo = juego.codigo(8) where id = m.grupo;
  return true;
end $$;

create function public.poner_avatar(archivo_ text) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); begin
  if archivo_ is not null and not juego.ruta_mia(archivo_, m) then perform juego.no('Archivo inválido.'); end if;
  update miembros set avatar = archivo_ where id = m.id;
end $$;

-- ============ Metas y semana ============
create function public.guardar_meta(datos jsonb) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); x metas; begin
  select * into x from metas where miembro = m.id and tipo = datos->>'tipo';
  if x.id is null then perform juego.crea_meta(m.id, datos); return; end if;
  if exists (select 1 from rescates where meta = x.id and estado in ('votando', 'oferta', 'aceptado', 'prueba', 'solo_carta')) then perform juego.no('Primero resuelve tu racha.'); end if;
  update metas set titulo = trim(datos->>'titulo'), mes = nullif(trim(datos->>'mes'), ''), confianza = (datos->>'confianza')::int, prueba = trim(datos->>'prueba') where id = x.id;
end $$;

create function public.poner_semana(meta_ uuid, lunes_ date, dias_ int, chica_ text) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); x metas; s semanas; h date := juego.hoy(); act date := juego.lunes(juego.hoy()); begin
  select * into x from metas where id = meta_ and miembro = m.id;
  if x.id is null then perform juego.no('Esa meta no es tuya.'); end if;
  if lunes_ <> act and not (lunes_ = act + 7 and extract(isodow from h) = 7) then perform juego.no('Esa semana no se puede cambiar.'); end if;
  select * into s from semanas where meta = x.id and lunes = lunes_;
  if x.tipo = 'constancia' then
    if dias_ is null or dias_ not between 1 and 7 then perform juego.no('Pon entre 1 y 7 días.'); end if;
    -- Bajarle a media semana sería hacer trampa.
    if lunes_ = act and dias_ < s.dias and h > act then perform juego.no('Solo le puedes bajar el lunes. Para eso está la carta Pausar racha.'); end if;
    if lunes_ = act and dias_ > s.dias and juego.ya_no_llega(x.id, act) is not null then perform juego.no('Esta semana ya no.'); end if;
    if lunes_ = act and dias_ > (select count(*) from fotos where meta = x.id and tipo = 'meta' and estado <> 'otra' and dia between act and h - 1) + (act + 7 - h) then perform juego.no('Ya no quedan tantos días en la semana.'); end if;
  else
    if coalesce(trim(chica_), '') = '' then perform juego.no('Pon un avance chico.'); end if;
  end if;
  if s.meta is not null and s.estado <> 'abierta' then perform juego.no('Esa semana ya se cerró.'); end if;
  insert into semanas (meta, lunes, dias, chica, puesta) values (x.id, lunes_, case when x.tipo = 'largo' then 1 else dias_ end, nullif(trim(chica_), ''), true)
    on conflict (meta, lunes) do update set dias = excluded.dias, chica = excluded.chica, puesta = true;
end $$;

-- ============ Fotos ============
create function public.subir_foto(tipo_ text, ref_ uuid, archivo_ text) returns uuid language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); h date := juego.hoy(); t timestamptz := juego.ahora(); d date; x metas; gol golpes; id_ uuid; r rescates; re retos; begin
  if not juego.ruta_mia(archivo_, m) then perform juego.no('Archivo inválido.'); end if;
  if not juego.hay_archivo(archivo_) then perform juego.no('La foto no llegó completa. Súbela otra vez.'); end if;
  d := h;
  if tipo_ = 'meta' then
    select * into x from metas where id = ref_ and miembro = m.id;
    if x.id is null then perform juego.no('Esa meta no es tuya.'); end if;
    d := coalesce((select q.dia from juego.dia_abierto(x.id) q), h);
    if exists (select 1 from fotos where meta = x.id and tipo = 'meta' and dia = d and estado <> 'otra') then perform juego.no('Ya subiste la de hoy.'); end if;
    if x.tipo = 'largo' and exists (select 1 from fotos where meta = x.id and tipo = 'meta' and estado <> 'otra' and dia between juego.lunes(d) and juego.lunes(d) + 6) then perform juego.no('Ya subiste la de esta semana.'); end if;
    select * into gol from golpes where para = m.id and carta = 'peso' and activo order by creado limit 1;
    if gol.id is not null then update golpes set activo = false where id = gol.id; end if;
    insert into fotos (grupo, miembro, meta, tipo, dia, archivo, peso, creado) values (m.grupo, m.id, x.id, 'meta', d, archivo_, gol.texto, t) returning id into id_;
  elsif tipo_ = 'rescate' then
    select * into r from rescates where id = ref_ and miembro = m.id and estado = 'aceptado';
    if r.id is null then perform juego.no('No hay condición pendiente.'); end if;
    update rescates set estado = 'prueba' where id = r.id;
    insert into fotos (grupo, miembro, meta, tipo, ref, dia, archivo, creado) values (m.grupo, m.id, r.meta, 'rescate', r.id, h, archivo_, t) returning id into id_;
  elsif tipo_ = 'reto' then
    select * into re from retos where id = ref_ and para = m.id and estado = 'aceptado';
    if re.id is null then perform juego.no('Ese reto no está activo.'); end if;
    update retos set estado = 'prueba' where id = re.id;
    insert into fotos (grupo, miembro, tipo, ref, dia, archivo, creado) values (m.grupo, m.id, 'reto', re.id, h, archivo_, t) returning id into id_;
  elsif tipo_ = 'relax' then
    if extract(isodow from h) <> 7 then perform juego.no('La foto de relax es de domingo.'); end if;
    if exists (select 1 from fotos where miembro = m.id and tipo = 'relax' and dia = h) then perform juego.no('Ya subiste la tuya.'); end if;
    insert into fotos (grupo, miembro, tipo, dia, archivo, estado, creado) values (m.grupo, m.id, 'relax', h, archivo_, 'vale', t) returning id into id_;
  else perform juego.no('Tipo de foto inválido.'); end if;
  return id_;
end $$;

create function public.validar(foto_ uuid, vale_ boolean, estampa_ text, x_ real, y_ real, peso_ok_ boolean) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); f fotos; re retos; begin
  select * into f from fotos where id = foto_ and grupo = m.grupo;
  if f.id is null then perform juego.no('Esa foto ya no está.'); end if;
  if f.miembro = m.id then perform juego.no('La tuya la valida alguien más.'); end if;
  if f.estado <> 'espera' then perform juego.no('Alguien ya la revisó.'); end if;
  if vale_ is null then perform juego.no('Falta tu respuesta.'); end if;
  if f.tipo = 'reto' then
    select * into re from retos where id = f.ref;
    if re.de = m.id then perform juego.no('Son tus monedas. La valida alguien más.'); end if;
  end if;
  if vale_ then
    if estampa_ is null or estampa_ not in ('guitarra', 'lapiz', 'pesa', 'reloj', 'libro') then estampa_ := 'reloj'; end if;
    perform juego.aprueba(f.id, m.id, estampa_, least(85, greatest(15, x_)), least(80, greatest(20, y_)), peso_ok_);
    return;
  end if;
  update fotos set estado = 'otra', quien = m.id, resuelta = juego.ahora() where id = f.id;
  -- El peso regresa a la siguiente foto.
  perform juego.regresa_peso(f);
  if f.tipo = 'reto' then update retos set estado = 'aceptado', vence = greatest(vence, juego.hoy() + 1) where id = f.ref and estado = 'prueba'; end if;
  if f.tipo = 'rescate' then update rescates set estado = 'aceptado', gracia = juego.a_las(juego.hoy() + 1, 12) where id = f.ref and estado = 'prueba'; end if;
end $$;

create function public.borrar_foto(foto_ uuid) returns text language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); f fotos; begin
  select * into f from fotos where id = foto_ and miembro = m.id;
  if f.estado = 'espera' then perform juego.retira(f.id); else update fotos set archivo = null where id = f.id; end if;
  return f.archivo;
end $$;

-- ============ Racha perdida ============
create function public.proponer(rescate_ uuid, texto_ text) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); r rescates; p uuid; begin
  select * into r from rescates where id = rescate_ and grupo = m.grupo and estado = 'votando';
  if r.id is null then perform juego.no('Esa votación ya cerró.'); end if;
  if r.miembro = m.id then perform juego.no('Tu condición la pone el grupo.'); end if;
  if length(trim(coalesce(texto_, ''))) < 3 then perform juego.no('Escribe la condición.'); end if;
  if exists (select 1 from propuestas x join votos v on v.propuesta = x.id where x.rescate = r.id and x.de = m.id and v.de <> m.id) then perform juego.no('Ya votaron por tu propuesta. No la puedes cambiar.'); end if;
  insert into propuestas (rescate, de, texto, creado) values (r.id, m.id, trim(texto_), juego.ahora())
    on conflict (rescate, de) do update set texto = excluded.texto returning id into p;
  insert into votos values (r.id, m.id, p) on conflict (rescate, de) do update set propuesta = excluded.propuesta;
  perform juego.al_dia(m.grupo);
end $$;

create function public.votar(propuesta_ uuid) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); r rescates; begin
  select r_.* into r from rescates r_ join propuestas p on p.rescate = r_.id where p.id = propuesta_ and r_.grupo = m.grupo and r_.estado = 'votando';
  if r.id is null then perform juego.no('Esa votación ya cerró.'); end if;
  if r.miembro = m.id then perform juego.no('Tu condición la pone el grupo.'); end if;
  insert into votos values (r.id, m.id, propuesta_) on conflict (rescate, de) do update set propuesta = excluded.propuesta;
  perform juego.al_dia(m.grupo);
end $$;

create function public.responder_rescate(rescate_ uuid, acepta boolean) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); r rescates; begin
  select * into r from rescates where id = rescate_ and miembro = m.id and estado in ('votando', 'oferta', 'aceptado', 'solo_carta');
  if r.id is null then perform juego.no('Ya se resolvió.'); end if;
  if acepta is null then perform juego.no('Falta tu respuesta.'); end if;
  if not acepta then perform juego.pierde(r.id); return; end if;
  if r.estado <> 'oferta' then perform juego.no('Todavía no hay condición.'); end if;
  if juego.uso_rescate(m.id, m.grupo) then perform juego.no('Ya usaste tu rescate de este mes.'); end if;
  update rescates set estado = 'aceptado', aceptado = true where id = r.id;
  -- Es un rescate por mes: si se cayeron dos, la otra solo se salva con carta.
  update rescates set estado = 'solo_carta' where miembro = m.id and id <> r.id and estado in ('votando', 'oferta');
end $$;

-- ============ Cartas ============
create function public.abrir_paquete(paquete_ uuid) returns text language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); p paquetes; c text; begin
  select * into p from paquetes where id = paquete_ and miembro = m.id and abierto is null;
  if p.id is null then perform juego.no('Ese paquete ya se abrió.'); end if;
  select x into c from unnest(array['salvar', 'pausar', 'extra', 'robo', 'peso', 'mordida']) x
    order by exists (select 1 from vistas where miembro = m.id and carta = x), random() limit 1;
  update paquetes set abierto = juego.ahora(), carta = c where id = p.id;
  perform juego.da_carta(m.id, c);
  return c;
end $$;

create function public.comprar_paquete() returns uuid language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); id_ uuid; lu date := juego.lunes(juego.hoy()); begin
  if exists (select 1 from paquetes where miembro = m.id and motivo = 'compra' and lunes = lu) then perform juego.no('Uno por semana. Vuelve el lunes.'); end if;
  if juego.saldo(m.id) < 300 then perform juego.no('Te faltan monedas. Cuesta 300.'); end if;
  perform juego.paga(m.id, -300, 'paquete');
  insert into paquetes (miembro, motivo, lunes) values (m.id, 'compra', lu) returning id into id_;
  return id_;
end $$;

create function public.usar_carta(carta_ text, a_quien uuid, texto_ text) returns text language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); o miembros; c uuid; x cartas; r rescates; s semanas; me uuid; h date := juego.hoy(); lu date := juego.lunes(juego.hoy()); begin
  select id into c from cartas where miembro = m.id and carta = carta_ and usada is null limit 1;
  if c is null then perform juego.no('No tienes esa carta.'); end if;
  if carta_ = 'salvar' then
    -- texto_ trae qué rescate, por si se cayeron dos metas el mismo día.
    select * into r from rescates where miembro = m.id and estado in ('votando', 'oferta', 'aceptado', 'solo_carta') and (texto_ is null or id::text = texto_) order by dia, racha desc limit 1;
    if r.id is null then perform juego.no('La puedes usar cuando se te caiga la racha.'); end if;
    perform juego.salva(r.id);
    update rescates set aceptado = false where id = r.id;
  elsif carta_ = 'pausar' then
    select id into me from metas where miembro = m.id and tipo = 'constancia';
    select * into s from semanas where meta = me and lunes = lu;
    if s.meta is null then perform juego.no('Solo sirve con una meta de constancia.'); end if;
    if s.estado <> 'abierta' or s.dias < 2 or exists (select 1 from rescates where meta = me and lunes = lu) then perform juego.no('Esta semana ya no se puede pausar.'); end if;
    update semanas set dias = dias - 1 where meta = me and lunes = lu;
    perform juego.revisa_semana(me, lu);
  elsif carta_ = 'extra' then
    if exists (select 1 from extras where miembro = m.id and dia = h) then perform juego.no('Hoy ya tienes tiempo extra.'); end if;
    insert into extras values (m.id, h);
  else
    o := juego.colega(m, a_quien);
    if o.regreso is not null and h - o.regreso < 7 then perform juego.no(o.nombre || ' acaba de regresar. Esta semana nadie le puede hacer nada.'); end if;
    if exists (select 1 from golpes where para = o.id and lunes = lu) then perform juego.no('A ' || o.nombre || ' ya le tocó esta semana.'); end if;
    if carta_ = 'robo' then
      select * into x from cartas where miembro = o.id and usada is null and carta in ('robo', 'peso', 'mordida') order by random() limit 1;
      if x.id is null then perform juego.no(o.nombre || ' no trae cartas con giribilla. No gastaste la tuya.'); end if;
      update cartas set miembro = m.id where id = x.id;
      insert into vistas values (m.id, x.carta) on conflict do nothing;
    elsif carta_ = 'peso' then
      if length(trim(coalesce(texto_, ''))) not between 3 and 60 then perform juego.no('Falta cómo se la vas a complicar.'); end if;
    end if;
    insert into golpes (grupo, de, para, carta, texto, lunes, activo, creado)
      values (m.grupo, m.id, o.id, carta_, case carta_ when 'peso' then trim(texto_) when 'robo' then x.carta end, lu, carta_ <> 'robo', juego.ahora());
  end if;
  update cartas set usada = juego.ahora() where id = c;
  return x.carta;
end $$;

-- ============ Retos ============
create function public.retar(a_quien uuid, texto_ text, vence_ date, monedas_ int) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); o miembros; begin
  o := juego.colega(m, a_quien);
  if length(trim(coalesce(texto_, ''))) not between 3 and 60 then perform juego.no('Falta qué tiene que hacer.'); end if;
  if vence_ is null or vence_ < juego.hoy() or vence_ > juego.hoy() + 14 then perform juego.no('Pon una fecha dentro de dos semanas.'); end if;
  if monedas_ is null or monedas_ < 50 or monedas_ % 50 <> 0 then perform juego.no('Va de 50 en 50.'); end if;
  if juego.saldo(m.id) < monedas_ then perform juego.no('No te alcanzan las monedas.'); end if;
  if exists (select 1 from retos where de = m.id and para = o.id and estado in ('lanzado', 'aceptado', 'prueba')) then perform juego.no('Ya tienes un reto abierto con ' || o.nombre || '.'); end if;
  perform juego.paga(m.id, -monedas_, 'reto_pone');
  insert into retos (grupo, de, para, texto, vence, monedas, creado) values (m.grupo, m.id, o.id, trim(texto_), vence_, monedas_, juego.ahora());
end $$;

create function public.responder_reto(reto_ uuid, acepta boolean) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); r retos; begin
  if acepta is null then perform juego.no('Falta tu respuesta.'); end if;
  update retos set estado = case when acepta then 'aceptado' else 'rajado' end, cerrado = case when acepta then null else juego.ahora() end
    where id = reto_ and para = m.id and (estado = 'lanzado' or (estado = 'aceptado' and not acepta)) returning * into r;
  if r.id is null then perform juego.no('Ese reto ya se resolvió.'); end if;
  if not acepta then perform juego.paga(r.de, r.monedas, 'reto_regresa'); end if;
end $$;

create function public.mandar_recado(a_quien uuid, texto_ text) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); o miembros; begin
  o := juego.colega(m, a_quien);
  if length(trim(coalesce(texto_, ''))) not between 1 and 200 then perform juego.no('Escribe tu mensaje.'); end if;
  if (select count(*) from recados where de = m.id and creado > juego.ahora() - interval '1 day') >= 20 then perform juego.no('Ya mandaste muchos hoy.'); end if;
  insert into recados (de, para, texto, creado) values (m.id, o.id, trim(texto_), juego.ahora());
end $$;

create function public.ver_recados() returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); begin update recados set visto = true where para = m.id; end $$;

-- ============ Racha de todos ============
-- Cada quien vota por una sola propuesta. Las que se quedan sin votos se van.
create function juego.quita_voto(m uuid, menos uuid default null) returns void language plpgsql set search_path = juego, pg_temp as $$
declare g uuid; begin
  select grupo into g from miembros where id = m;
  delete from comun_gente p using comunes x where p.comun = x.id and x.grupo = g and x.estado = 'propuesta' and p.miembro = m and x.id is distinct from menos;
  delete from comunes x where x.grupo = g and x.estado = 'propuesta' and not exists (select 1 from comun_gente where comun = x.id);
end $$;

-- El día suma cuando cumplieron todos los que están adentro.
create function juego.suma_comun(co uuid) returns void language plpgsql set search_path = juego, pg_temp as $$
declare c comunes; h date := juego.hoy(); x record; begin
  if exists (select 1 from comun_suma where comun = co and dia = h)
    or not exists (select 1 from comun_dias d join comun_gente g on g.comun = d.comun and g.miembro = d.miembro where d.comun = co and d.dia = h)
    or exists (select 1 from comunes where id = co and cayo = h)
    or exists (select 1 from comun_gente g where g.comun = co and g.desde <= h and not exists (select 1 from comun_dias d where d.comun = co and d.miembro = g.miembro and d.dia = h)) then return; end if;
  insert into comun_suma values (co, h);
  update comunes set dias = dias + 1, limpios = limpios + 1 where id = co returning * into c;
  if c.limpios >= 7 then
    update comunes set limpios = 0, vidas = least(3, vidas + 1) where id = co;
    for x in select miembro from comun_gente where comun = co and desde <= h loop perform juego.paga(x.miembro, 50, 'racha_de_todos'); end loop;
  end if;
end $$;

create function juego.deja_comun(co uuid, m uuid) returns void language plpgsql set search_path = juego, pg_temp as $$ begin
  delete from comun_gente where comun = co and miembro = m;
  delete from comunes c where c.id = co and c.estado <> 'rota' and not exists (select 1 from comun_gente where comun = c.id);
  if exists (select 1 from comunes where id = co and estado = 'activa') then perform juego.suma_comun(co); end if;
end $$;

create function public.proponer_comun(titulo_ text) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); c uuid; begin
  if length(trim(coalesce(titulo_, ''))) not between 3 and 40 then perform juego.no('Escribe la meta en una frase corta.'); end if;
  perform juego.quita_voto(m.id);
  if (select count(*) from comunes where grupo = m.grupo and estado = 'propuesta') >= 6 then perform juego.no('Ya hay seis propuestas. Vota por una.'); end if;
  insert into comunes (grupo, titulo, de, creado) values (m.grupo, trim(titulo_), m.id, juego.ahora()) returning id into c;
  insert into comun_gente values (c, m.id, juego.hoy());
end $$;

create function public.entrar_comun(comun_ uuid) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); c comunes; begin
  select * into c from comunes where id = comun_ and grupo = m.grupo and estado in ('propuesta', 'activa');
  if c.id is null then perform juego.no('Esa meta ya no está.'); end if;
  insert into comun_gente values (c.id, m.id, case when c.estado = 'activa' then juego.hoy() + 1 else juego.hoy() end) on conflict do nothing;
  if c.estado = 'propuesta' then perform juego.quita_voto(m.id, c.id); end if;
end $$;

create function public.salir_comun(comun_ uuid) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); begin
  if not exists (select 1 from comunes where id = comun_ and grupo = m.grupo) then perform juego.no('Esa meta ya no está.'); end if;
  perform juego.deja_comun(comun_, m.id);
end $$;

create function public.responder_comun(comun_ uuid, cumplio_ boolean) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); c comunes; h date := juego.hoy(); begin
  select * into c from comunes where id = comun_ and grupo = m.grupo and estado = 'activa';
  if c.id is null or not exists (select 1 from comun_gente where comun = c.id and miembro = m.id and desde <= h) then perform juego.no('Todavía no estás en esa racha.'); end if;
  if exists (select 1 from comun_dias where comun = c.id and miembro = m.id and dia = h) then perform juego.no('Ya contestaste hoy.'); end if;
  insert into comun_dias values (c.id, m.id, h, cumplio_);
  if not cumplio_ then
    update comunes set vidas = vidas - 1, limpios = 0, cayo = h, estado = case when vidas <= 1 then 'rota' else estado end where id = c.id;
    return;
  end if;
  perform juego.suma_comun(c.id);
end $$;

create function public.reiniciar_comun(comun_ uuid) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); c comunes; n uuid; h date := juego.hoy(); begin
  select * into c from comunes where id = comun_ and grupo = m.grupo and estado = 'rota';
  if c.id is null or exists (select 1 from comunes where grupo = m.grupo and estado = 'activa') then perform juego.no('Ya hay otra racha andando.'); end if;
  if (select count(*) from (select miembro from comun_gente where comun = c.id union select m.id) q) < 3 then perform juego.no('Se necesitan al menos tres para cargarla.'); end if;
  insert into comunes (grupo, titulo, de, estado, mes, creado) values (m.grupo, c.titulo, m.id, 'activa', juego.mes_de(m.grupo, h), juego.ahora()) returning id into n;
  insert into comun_gente select n, miembro, h + 1 from comun_gente where comun = c.id;
  insert into comun_gente values (n, m.id, h + 1) on conflict do nothing;
end $$;

-- ============ Cierre del mes ============
create function juego.mes_abierto(g uuid) returns int language sql stable set search_path = juego, pg_temp as $$
  select case when (juego.lunes(juego.hoy()) - inicio) / 28 >= 1 then (juego.lunes(juego.hoy()) - inicio) / 28 - 1 end from grupos where id = g
$$;

create function public.votar_mes(a_quien uuid, carta_ text) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); o miembros; n int := juego.mes_abierto(m.grupo); begin
  o := juego.colega(m, a_quien);
  if n is null or exists (select 1 from mes_gana where grupo = m.grupo and mes = n) then perform juego.no('La votación del mes está cerrada.'); end if;
  if carta_ is null or carta_ not in ('salvar', 'pausar', 'extra', 'robo', 'peso', 'mordida') then perform juego.no('Falta qué carta le regalas.'); end if;
  insert into mes_votos values (m.grupo, n, m.id, o.id, carta_) on conflict (grupo, mes, de) do update set para = excluded.para, carta = excluded.carta;
  perform juego.al_dia(m.grupo);
end $$;

create function public.ayudar(a_quien uuid, como_ text, texto_ text) returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); o miembros; n int := juego.mes_abierto(m.grupo); c uuid; begin
  o := juego.colega(m, a_quien);
  if n is null then perform juego.no('Todavía no cierra el mes.'); end if;
  if exists (select 1 from mes_ayuda where grupo = m.grupo and mes = n and de = m.id) then perform juego.no('Ya ayudaste este mes.'); end if;
  if como_ = 'carta' then
    select id into c from cartas where miembro = m.id and usada is null and carta in ('salvar', 'pausar', 'extra') order by carta = 'salvar' desc limit 1;
    if c is null then perform juego.no('No tienes cartas que salvan.'); end if;
    update cartas set miembro = o.id where id = c;
    insert into vistas select o.id, carta from cartas where id = c on conflict do nothing;
  elsif como_ = 'chica' then
    if length(trim(coalesce(texto_, ''))) < 3 then perform juego.no('Escribe la meta que le propones.'); end if;
  elsif como_ is distinct from 'lunes' then perform juego.no('Escoge cómo ayudar.'); end if;
  insert into mes_ayuda values (m.grupo, n, m.id, o.id, como_, nullif(trim(texto_), ''));
end $$;

-- ============ Borrarse ============
create function public.borrarme() returns void language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros := juego.yo(); begin perform juego.quita_miembro(m.id); end $$;

-- ============ Todo lo que pinta la app ============
create function public.estado() returns jsonb language plpgsql security definer set search_path = juego, pg_temp as $$
declare m miembros; h date := juego.hoy(); g grupos; lu date := juego.lunes(juego.hoy()); mc int; begin
  if not exists (select 1 from aparatos where uid = auth.uid()) then return null; end if;
  m := juego.yo();
  select * into g from grupos where id = m.grupo;
  mc := juego.mes_abierto(g.id);
  return jsonb_build_object(
    'hoy', h, 'ahora', juego.ahora(), 'lunes', lu, 'yo', m.id,
    'grupo', jsonb_build_object('id', g.id, 'nombre', g.nombre, 'codigo', g.codigo, 'inicio', g.inicio, 'semana', (lu - g.inicio) / 7 % 4 + 1, 'mes', (lu - g.inicio) / 28),
    'monedas', juego.saldo(m.id),
    'gente', (select jsonb_agg(jsonb_build_object('id', x.id, 'nombre', x.nombre, 'color', x.color, 'avatar', x.avatar, 'frenos', x.frenos,
        'protegido', x.regreso is not null and h - x.regreso < 7,
        'golpeado', exists (select 1 from golpes where para = x.id and lunes = lu),
        'sin_subir', h - coalesce((select max(dia) from fotos where miembro = x.id and tipo = 'meta' and estado <> 'otra'), (x.creado at time zone 'America/Mexico_City')::date),
        'metas', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'tipo', t.tipo, 'titulo', t.titulo, 'mes', t.mes, 'hoy', t.hoy, 'etapa', t.etapa, 'confianza', t.confianza, 'prueba', t.prueba, 'racha', t.racha, 'mejor', t.mejor,
            'abierto', case when x.id = m.id then (select jsonb_build_object('dia', q.dia, 'hasta', q.hasta) from juego.dia_abierto(t.id) q) end,
            'semanas', (select jsonb_agg(jsonb_build_object('lunes', s.lunes, 'dias', s.dias, 'chica', s.chica, 'puesta', s.puesta, 'estado', s.estado) order by s.lunes) from semanas s where s.meta = t.id and s.lunes >= lu - 56)) order by t.tipo), '[]') from metas t where t.miembro = x.id)) order by x.creado) from miembros x where x.grupo = g.id),
    'fotos', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'de', f.miembro, 'meta', f.meta, 'tipo', f.tipo, 'ref', f.ref, 'dia', f.dia, 'archivo', f.archivo, 'estado', f.estado, 'quien', f.quien, 'estampa', f.estampa, 'x', f.ex, 'y', f.ey, 'peso', f.peso, 'peso_ok', f.peso_ok, 'creado', f.creado) order by f.creado desc), '[]') from fotos f where f.grupo = g.id and f.dia >= lu - 56),
    'cartas', (select coalesce(jsonb_object_agg(carta, n), '{}') from (select carta, count(*) n from cartas where miembro = m.id and usada is null group by carta) q),
    'vistas', (select coalesce(jsonb_agg(carta), '[]') from vistas where miembro = m.id),
    'paquetes', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'motivo', motivo, 'lunes', lunes, 'carta', carta, 'abierto', abierto is not null) order by lunes desc), '[]') from paquetes where miembro = m.id and lunes >= lu - 28),
    'paquetes_grupo', (select coalesce(jsonb_agg(jsonb_build_object('de', p.miembro, 'motivo', p.motivo, 'lunes', p.lunes)), '[]') from paquetes p join miembros x on x.id = p.miembro where x.grupo = g.id and p.motivo <> 'compra' and p.lunes >= lu - 56),
    'extra', exists (select 1 from extras where miembro = m.id and dia = h),
    'fuera', (select coalesce(jsonb_agg(jsonb_build_object('para', para, 'votos', n, 'mio', mio)), '[]') from (select v.para, count(*) n, bool_or(v.de = m.id) mio from fuera v join miembros x on x.id = v.para where x.grupo = g.id and v.para <> m.id and v.creado >= juego.ahora() - interval '7 days' group by v.para) q),
    'golpes', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'de', de, 'para', para, 'carta', carta, 'texto', texto, 'activo', activo, 'creado', creado) order by creado desc), '[]') from golpes where grupo = g.id and lunes >= lu - 28),
    'rescates', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'de', r.miembro, 'meta', r.meta, 'lunes', r.lunes, 'dia', r.dia, 'vota_hasta', r.vota_hasta, 'hasta', coalesce(r.gracia, juego.a_las(r.dia + 1, 0)), 'estado', r.estado, 'condicion', r.condicion, 'racha', r.racha,
        'propuestas', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'de', p.de, 'texto', p.texto, 'votos', (select coalesce(jsonb_agg(v.de), '[]') from votos v where v.propuesta = p.id)) order by p.creado), '[]') from propuestas p where p.rescate = r.id)) order by r.dia desc), '[]') from rescates r where r.grupo = g.id and r.dia >= lu - 28),
    'retos', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'de', de, 'para', para, 'texto', texto, 'vence', vence, 'monedas', monedas, 'estado', estado, 'creado', creado, 'cerrado', cerrado) order by creado desc), '[]') from retos where grupo = g.id and creado > juego.ahora() - interval '60 days'),
    'recados', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'de', de, 'texto', texto, 'visto', visto, 'creado', creado) order by creado desc), '[]') from recados where para = m.id and creado > juego.ahora() - interval '14 days'),
    -- Nunca dice quién cayó ni quiénes contestaron: se podría deducir. Solo cuántos.
    'comunes', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'titulo', c.titulo, 'de', c.de, 'estado', c.estado, 'dias', c.dias, 'vidas', c.vidas, 'limpios', c.limpios,
        'gente', (select coalesce(jsonb_agg(p.miembro), '[]') from comun_gente p where p.comun = c.id),
        'desde_manana', exists (select 1 from comun_gente p where p.comun = c.id and p.miembro = m.id and p.desde > h),
        'empiezan_manana', (select coalesce(jsonb_agg(p.miembro), '[]') from comun_gente p where p.comun = c.id and p.desde > h),
        'cuantos', (select count(*) from comun_dias d join comun_gente p on p.comun = d.comun and p.miembro = d.miembro where d.comun = c.id and d.dia = h),
        'mia', (select d.cumplio from comun_dias d where d.comun = c.id and d.dia = h and d.miembro = m.id),
        'cayo_alguien', c.cayo is not distinct from h) order by c.creado desc), '[]')
      from comunes c where c.grupo = g.id and (c.estado <> 'rota' or c.id = (select id from comunes where grupo = g.id and estado = 'rota' order by creado desc limit 1))),
    'cierre', case when mc is not null then jsonb_build_object('mes', mc, 'desde', g.inicio + mc * 28, 'hasta', g.inicio + mc * 28 + 27,
        'mi_voto', (select jsonb_build_object('para', para, 'carta', carta) from mes_votos where grupo = g.id and mes = mc and de = m.id),
        'votaron', (select count(*) from mes_votos where grupo = g.id and mes = mc),
        'gano', (select jsonb_build_object('quien', miembro, 'carta', carta, 'votos', votos) from mes_gana where grupo = g.id and mes = mc),
        'mi_ayuda', (select jsonb_build_object('para', para, 'como', como, 'texto', texto) from mes_ayuda where grupo = g.id and mes = mc and de = m.id),
        'para_mi', (select coalesce(jsonb_agg(jsonb_build_object('de', de, 'como', como, 'texto', texto)), '[]') from mes_ayuda where grupo = g.id and mes = mc and para = m.id)) end
  );
end $$;

-- Para las reglas de almacenamiento: ¿esta carpeta es de mi grupo? ¿es mía?
create function public.mi_carpeta(archivo_ text, solo_mia boolean) returns boolean language sql stable security definer set search_path = juego, pg_temp as $$
  select exists (select 1 from miembros m join aparatos a on a.miembro = m.id where a.uid = auth.uid()
    and split_part(archivo_, '/', 1) = m.grupo::text and (not solo_mia or split_part(archivo_, '/', 2) = m.id::text))
$$;

-- Quitar archivos: los míos, y los de quien ya no está en mi grupo.
create function public.puedo_quitar(archivo_ text) returns boolean language sql stable security definer set search_path = juego, pg_temp as $$
  select public.mi_carpeta(archivo_, true) or (public.mi_carpeta(archivo_, false) and not exists (select 1 from miembros where id::text = split_part(archivo_, '/', 2)))
$$;

-- ============ Permisos ============
do $$ declare f record; begin
  for f in select p.oid::regprocedure s, n.nspname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'juego'
      or (n.nspname = 'public' and p.proname in ('crear_grupo','invitacion','entrar','recuperar','nueva_llave','poner_avatar','guardar_meta','poner_semana','subir_foto','validar','borrar_foto','proponer','votar','responder_rescate','abrir_paquete','comprar_paquete','usar_carta','retar','responder_reto','mandar_recado','ver_recados','proponer_comun','entrar_comun','salir_comun','responder_comun','reiniciar_comun','votar_mes','ayudar','borrarme','estado','mi_carpeta','puedo_quitar','cambiar_codigo','sacar')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s);
    if f.nspname = 'public' then execute format('grant execute on function %s to authenticated', f.s); end if;
  end loop;
end $$;
