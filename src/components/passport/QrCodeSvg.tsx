import React, { useMemo } from "react"
import { generateQrMatrix } from "@/lib/qr-generator"

interface QrCodeSvgProps {
  value: string
  size?: number
  className?: string
  foregroundColor?: string
  backgroundColor?: string
  margin?: number
}

export function QrCodeSvg({
  value,
  size = 140,
  className = "",
  foregroundColor = "#000000",
  backgroundColor = "#ffffff",
  margin = 2,
}: QrCodeSvgProps) {
  const matrix = useMemo(() => {
    try {
      return generateQrMatrix(value)
    } catch {
      return []
    }
  }, [value])

  if (!matrix.length) {
    return null
  }

  const moduleCount = matrix.length
  const totalSize = moduleCount + margin * 2

  // Build SVG path for black modules
  const pathData = matrix
    .flatMap((row, r) =>
      row.map((isDark, c) =>
        isDark ? `M${c + margin},${r + margin}h1v1h-1z` : null,
      ),
    )
    .filter(Boolean)
    .join(" ")

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${totalSize} ${totalSize}`}
      width={size}
      height={size}
      className={className}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`QR Code para ${value}`}
    >
      <rect width={totalSize} height={totalSize} fill={backgroundColor} />
      <path d={pathData} fill={foregroundColor} />
    </svg>
  )
}
