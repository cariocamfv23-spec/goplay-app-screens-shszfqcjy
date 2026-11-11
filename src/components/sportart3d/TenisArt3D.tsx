import {
  GroundShadow3D,
  SportArt3DSvg,
  Specular3D,
  type ArtComponent3D,
} from "./sport-art-3d-base"

/**
 * TÊNIS 3D — raquete com moldura volumétrica (material escuro em relevo
 * com brilho dourado na aresta), cabeamento real (cordas entrelaçadas
 * com sombra), cabo emborrachado e bola 3D com costura em volume.
 * Iluminação de estúdio violeta. Fundo transparente.
 */

const GOLD_SOFT = "#fde68a"
const GOLD_MAIN = "#fbbf24"
const GOLD_DEEP = "#92400e"
const SERENITY_DEEP = "#4c1d95"
const VIOLET_INK = "#2e1065"

export const TenisArt3D: ArtComponent3D = (props) => {
  const uid = "art3d-tenis"
  const strings: string[] = []
  // Cordas verticais (curvadas acompanhando o aro elíptico)
  for (let i = -3; i <= 3; i++) {
    const x = 74 + i * 5.4
    strings.push(
      `M ${x} ${64 - Math.abs(i) * 2.4} C ${x - 1.4} 76 ${x - 1.4} 86 ${x} ${92 - Math.abs(i) * 2.8}`,
    )
  }
  // Cordas horizontais
  for (let j = -3; j <= 3; j++) {
    const y = 78 + j * 4.6
    strings.push(
      `M ${74 - Math.abs(j) * 4.2} ${y} C 74 ${y + 1.2} 86 ${y + 1.2} ${86 + Math.abs(j) * 4.2} ${y}`,
    )
  }

  return (
    <SportArt3DSvg
      uid={uid}
      size={props.size}
      className={props.className}
      title={props.title}
    >
      <GroundShadow3D uid={uid} cx={62} cy={108} rx={30} ry={6} />

      <g filter={`url(#${uid}-drop)`} transform="rotate(-18 60 60)">
        {/* Sombra interna da moldura (anel externo) */}
        <ellipse
          cx="78"
          cy="74"
          rx="27"
          ry="33"
          transform="rotate(24 78 74)"
          fill={VIOLET_INK}
          opacity="0.35"
        />

        {/* Moldura da raquete: anel elíptico com volume (gradiente próprio) */}
        <ellipse
          cx="76"
          cy="72"
          rx="26"
          ry="32"
          transform="rotate(24 76 72)"
          fill="none"
          stroke={`url(#${uid}-body)`}
          strokeWidth="9"
        />
        <ellipse
          cx="76"
          cy="72"
          rx="26"
          ry="32"
          transform="rotate(24 76 72)"
          fill="none"
          stroke={GOLD_MAIN}
          strokeWidth="1.6"
          strokeOpacity="0.9"
        />
        <ellipse
          cx="76"
          cy="72"
          rx="21.5"
          ry="27.5"
          transform="rotate(24 76 72)"
          fill="none"
          stroke={GOLD_SOFT}
          strokeWidth="0.9"
          strokeOpacity="0.55"
        />

        {/* Cabeamento real: cordas com sombra (duas passadas deslocadas) */}
        <g stroke={VIOLET_INK} strokeWidth="1.7" opacity="0.55" fill="none">
          {strings.map((d, i) => (
            <path key={`s${i}`} d={d} transform="translate(0.8 1)" />
          ))}
        </g>
        <g stroke={GOLD_SOFT} strokeWidth="0.95" opacity="0.92" fill="none">
          {strings.map((d, i) => (
            <path key={`s${i}`} d={d} />
          ))}
        </g>

        {/* Gargalo + cabo emborrachado em volume */}
        <path
          d="M 58 96 L 40 114"
          stroke={SERENITY_DEEP}
          strokeWidth="10"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 58 96 L 40 114"
          stroke={`url(#${uid}-body)`}
          strokeWidth="7"
          strokeLinecap="round"
          fill="none"
        />
        {/* grip com faixas douradas (fita) */}
        <path
          d="M 52 102 L 36 118"
          stroke={GOLD_DEEP}
          strokeWidth="7"
          strokeLinecap="round"
          fill="none"
          opacity="0.9"
        />
        <g stroke={GOLD_MAIN} strokeWidth="1.1" opacity="0.9">
          <path d="M 49 99 L 54 105" />
          <path d="M 45 103 L 50 109" />
          <path d="M 41 107 L 46 113" />
        </g>

        {/* BOLA 3D de tênis com costura volumétrica */}
        <g transform="rotate(0)">
          <circle cx="34" cy="26" r="15" fill={`url(#${uid}-body)`} />
          {/* costura em relevo */}
          <path
            d="M 21 20 C 28 22 30 28 22 34 M 47 18 C 39 21 38 29 45 33"
            stroke="#3b0764"
            strokeWidth="3.4"
            fill="none"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M 21 20 C 28 22 30 28 22 34 M 47 18 C 39 21 38 29 45 33"
            stroke={GOLD_SOFT}
            strokeWidth="1.5"
            fill="none"
            strokeLinecap="round"
          />
          {/* oclusão da bola */}
          <circle cx="34" cy="26" r="15" fill={`url(#${uid}-occ)`} />
          {/* rim dourado na bola */}
          <g filter={`url(#${uid}-blur1)`} opacity="0.85">
            <circle
              cx="34"
              cy="26"
              r="14.4"
              fill="none"
              stroke={`url(#${uid}-rim)`}
              strokeWidth="2.6"
            />
          </g>
          <Specular3D uid={uid} cx={28} cy={19} rx={6} ry={3.6} rotate={-30} />
          <circle cx="27" cy="18" r="1.6" fill="#ffffff" opacity="0.9" />
        </g>
      </g>
    </SportArt3DSvg>
  )
}
