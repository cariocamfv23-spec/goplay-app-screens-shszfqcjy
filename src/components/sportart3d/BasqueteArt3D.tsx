import {
  AmbientOcclusion3D,
  GroundShadow3D,
  RimLight3D,
  SportArt3DSvg,
  Specular3D,
  type ArtComponent3D,
} from "./sport-art-3d-base"

const GOLD_MAIN = "#fbbf24"

/**
 * BASQUETE 3D — bola emborrachada com canais profundos: relevo de estúdio
 * com sulcos escuros (sombra interna) e brilho dourado nas arestas,
 * oclusão ambiente, luz de rim dourada e reflexo especular. Fundo
 * transparente.
 */

export const BasqueteArt3D: ArtComponent3D = (props) => {
  const uid = "art3d-basquete"
  return (
    <SportArt3DSvg
      uid={uid}
      size={props.size}
      className={props.className}
      title={props.title}
    >
      <GroundShadow3D uid={uid} />

      <g filter={`url(#${uid}-drop)`}>
        {/* Corpo volumétrico */}
        <circle cx="60" cy="56" r="44" fill={`url(#${uid}-body)`} />

        {/* Textura emborrachada: micro-pontos sutis (bump de material) */}
        <g opacity="0.16">
          {Array.from({ length: 7 }).map((_, row) =>
            Array.from({ length: 7 }).map((_, col) => {
              const cx = 22 + col * 12.6
              const cy = 18 + row * 12.6
              const dx = cx - 60
              const dy = cy - 56
              if (dx * dx + dy * dy > 1764) return null
              return (
                <circle
                  key={`${row}-${col}`}
                  cx={cx}
                  cy={cy}
                  r="1.05"
                  fill="#2e1065"
                />
              )
            }),
          )}
        </g>

        {/* Canais profundos: sulco escuro + aresta dourada (volume real) */}
        <g>
          {/* vertical */}
          <path
            d="M 60 12 C 55 28 55 84 60 100"
            stroke="#3b0764"
            strokeWidth="3.4"
            fill="none"
            opacity="0.7"
          />
          <path
            d="M 60 12 C 55 28 55 84 60 100"
            stroke={GOLD_MAIN}
            strokeWidth="1.4"
            fill="none"
            strokeOpacity="0.85"
          />
          {/* horizontal */}
          <path
            d="M 16 56 C 34 50 86 50 104 56"
            stroke="#3b0764"
            strokeWidth="3.4"
            fill="none"
            opacity="0.7"
          />
          <path
            d="M 16 56 C 34 50 86 50 104 56"
            stroke={GOLD_MAIN}
            strokeWidth="1.4"
            fill="none"
            strokeOpacity="0.85"
          />
          {/* curvas laterais */}
          <path
            d="M 24 20 C 42 34 42 78 24 92"
            stroke="#3b0764"
            strokeWidth="3.2"
            fill="none"
            opacity="0.65"
          />
          <path
            d="M 24 20 C 42 34 42 78 24 92"
            stroke={GOLD_MAIN}
            strokeWidth="1.3"
            fill="none"
            strokeOpacity="0.8"
          />
          <path
            d="M 96 20 C 78 34 78 78 96 92"
            stroke="#3b0764"
            strokeWidth="3.2"
            fill="none"
            opacity="0.65"
          />
          <path
            d="M 96 20 C 78 34 78 78 96 92"
            stroke={GOLD_MAIN}
            strokeWidth="1.3"
            fill="none"
            strokeOpacity="0.8"
          />
        </g>

        {/* Oclusão ambiente */}
        <AmbientOcclusion3D uid={uid} />

        {/* Luz de rim dourada */}
        <RimLight3D uid={uid} />

        {/* Reflexos especulares (borracha com brilho suave) */}
        <Specular3D
          uid={uid}
          cx={43}
          cy={30}
          rx={12}
          ry={6.5}
          rotate={-30}
          opacity={0.8}
        />
        <Specular3D
          uid={uid}
          cx={52}
          cy={72}
          rx={6}
          ry={3}
          rotate={18}
          opacity={0.35}
        />

        {/* Ponto quente */}
        <circle cx="41" cy="27" r="2.4" fill="#ffffff" opacity="0.8" />
      </g>
    </SportArt3DSvg>
  )
}
