import {
  AmbientOcclusion3D,
  GroundShadow3D,
  RimLight3D,
  SportArt3DSvg,
  Specular3D,
  type ArtComponent3D,
} from "./sport-art-3d-base"

const GOLD_SOFT = "#fde68a"

/**
 * FUTEBOL 3D — bola com volume escultural: gomos esféricos em relevo
 * (painéis curvos com sombra interna), costuras em Dourado Soft com
 * profundidade, oclusão ambiente, luz de rim dourada e reflexo especular.
 * Iluminação de estúdio violeta. Fundo transparente.
 */

interface Painel3D {
  cx: number
  cy: number
  rx: number
  ry: number
  rot: number
}

const PANELS: Painel3D[] = [
  { cx: 60, cy: 20, rx: 15.5, ry: 10.5, rot: 0 },
  { cx: 86, cy: 36, rx: 14, ry: 12, rot: 42 },
  { cx: 88, cy: 68, rx: 14, ry: 12, rot: 118 },
  { cx: 60, cy: 92, rx: 15.5, ry: 10.5, rot: 0 },
  { cx: 32, cy: 68, rx: 14, ry: 12, rot: 62 },
  { cx: 33, cy: 36, rx: 14, ry: 12, rot: -42 },
]

export const FutebolArt3D: ArtComponent3D = (props) => {
  const uid = "art3d-futebol"
  return (
    <SportArt3DSvg
      uid={uid}
      size={props.size}
      className={props.className}
      title={props.title}
    >
      <GroundShadow3D uid={uid} />

      {/* Corpo esférico com iluminação de estúdio */}
      <g filter={`url(#${uid}-drop)`}>
        <circle cx="60" cy="56" r="44" fill={`url(#${uid}-body)`} />

        {/* Gomos: painéis curvos em relevo (cada um com sombra interna) */}
        {PANELS.map((p, i) => (
          <g key={i} transform={`rotate(${p.rot} ${p.cx} ${p.cy})`}>
            <path
              d={`M ${p.cx - p.rx} ${p.cy}
                  C ${p.cx - p.rx} ${p.cy - p.ry * 1.5}
                    ${p.cx + p.rx} ${p.cy - p.ry * 1.5}
                    ${p.cx + p.rx} ${p.cy} Z`}
              fill={`url(#${uid}-panel)`}
              opacity="0.85"
            />
            <path
              d={`M ${p.cx - p.rx} ${p.cy}
                  C ${p.cx - p.rx} ${p.cy - p.ry * 1.5}
                    ${p.cx + p.rx} ${p.cy - p.ry * 1.5}
                    ${p.cx + p.rx} ${p.cy} Z`}
              fill="none"
              stroke={GOLD_SOFT}
              strokeWidth="1.6"
              strokeOpacity="0.75"
            />
          </g>
        ))}

        {/* Costura central em Dourado Soft com relevo (sombra própria) */}
        <g opacity="0.95">
          <path
            d="M 60 56 C 60 40 58 30 60 12 M 60 56 C 60 72 58 82 60 100"
            stroke="#5b21b6"
            strokeWidth="3"
            fill="none"
            opacity="0.55"
          />
          <path
            d="M 60 56 C 60 40 58 30 60 12 M 60 56 C 60 72 58 82 60 100"
            stroke={GOLD_SOFT}
            strokeWidth="1.7"
            fill="none"
          />
          <path
            d="M 16 56 C 32 50 48 50 60 56 C 72 62 88 62 104 56"
            stroke="#5b21b6"
            strokeWidth="3"
            fill="none"
            opacity="0.5"
          />
          <path
            d="M 16 56 C 32 50 48 50 60 56 C 72 62 88 62 104 56"
            stroke={GOLD_SOFT}
            strokeWidth="1.6"
            fill="none"
            strokeOpacity="0.9"
          />
        </g>

        {/* Oclusão ambiente: volume afunda nas bordas */}
        <AmbientOcclusion3D uid={uid} />

        {/* Luz de rim dourada (contraluz de estúdio) */}
        <RimLight3D uid={uid} />

        {/* Reflexos especulares */}
        <Specular3D uid={uid} cx={42} cy={28} rx={13} ry={7.5} rotate={-28} />
        <Specular3D
          uid={uid}
          cx={50}
          cy={70}
          rx={7}
          ry={3.4}
          rotate={20}
          opacity={0.4}
        />

        {/* Ponto quente de luz principal */}
        <circle cx="40" cy="24" r="2.6" fill="#ffffff" opacity="0.85" />
      </g>
    </SportArt3DSvg>
  )
}
