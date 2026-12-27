<div align="center">

<img src="public/favicon.svg" width="80" alt="Logo de Efeméride Diaria" />

# Efeméride Diaria

**Cinco noticias con foto cada día. ¿En qué año ocurrieron?**

[Jugar](https://efemeride.cristiansg.dev)

</div>

## Cómo se juega

Cada noticia trae una foto y un pie sin fechas. Se elige un año sobre una regla
que va de 1850 a hoy y entonces hay dos opciones:

| Jugada | Qué pasa | Vale como máximo |
|--------|----------|------------------|
| Plantarse a la primera | Puntúa ya | 100 |
| Tantear una vez | Dice si es antes o después y tacha lo descartado | 70 |
| Tantear dos veces | Última pista | 40 |

Los puntos bajan según la distancia y llegan a cero a los 30 años. El día suma
hasta 500 y termina con las cinco noticias sobre la misma regla.

Además: hemeroteca por meses, estadísticas (error medio, épocas que se dan
mejor, distribución de puntos), racha, récord y resultado para compartir sin
revelar años. Todo se guarda en `localStorage`; no hay cuentas ni backend.

## De dónde salen las noticias

Cada día es un JSON estático en `data/`. Hay dos formas de crearlo:

**Curado** (preferente). Una persona, o Claude Code con `/curar`, mira las fotos,
elige, escribe titular y pie y publica.

```bash
npm run candidatos -- 2027-01-01 --dias 7   # reúne eventos y fotos
npm run buscar -- 2027-01-01 ID "texto"     # busca una foto mejor en Commons
npm run publicar -- 2027-01-01 --dias 7     # valida y genera los packs
```

El publicador rechaza pies con años, décadas, siglos o aniversarios, y fotos que
ya hayan salido.

**Automático** (red de seguridad). `npm run generar` usa el *on this day* de
Wikipedia en español y descarta fotos repetidas, logos, mapas, mosaicos y
postales de países o ciudades. Nunca pisa un pack existente. GitHub Actions lo
lanza dos veces al día y deja preparados hoy y los tres días siguientes.

## Desarrollo

Node 22 o superior.

```bash
npm install
npm run dev
npm test
npm run lint
npm run build
```

React 18, TypeScript, Vite, CSS Modules y Vitest. Los packs se sirven desde
`/data` gracias al enlace `public/data` a `../data`.

Detrás de un proxy, los scripts necesitan `NODE_USE_ENV_PROXY=1`.
