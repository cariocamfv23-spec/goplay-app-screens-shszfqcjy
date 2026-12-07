// Central de Oportunidades — Onda 2 — posições da modalidade para os selects:
// catálogo local (sport-positions-catalog) mesclado com a tabela sport_positions
// quando houver linhas cadastradas para a modalidade.
import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase/client"
import { SPORT_POSITIONS_CATALOG } from "@/services/sport-positions-catalog"
import type { PositionOption } from "./match-form-controls"

function catalogFor(modality: string): PositionOption[] {
  return (SPORT_POSITIONS_CATALOG[modality] ?? []).map((entry) => ({
    value: entry.position,
    label: entry.position_label ?? entry.position,
  }))
}

export function usePositionOptions(modality: string) {
  const [options, setOptions] = useState<PositionOption[]>([])

  useEffect(() => {
    let active = true
    if (!modality) {
      setOptions([])
      return
    }
    const catalogOptions: PositionOption[] = catalogFor(modality)
    const dbRows: PositionOption[] = []
    setOptions(catalogOptions)
    ;(async () => {
      const { data, error } = await supabase
        .from("sport_positions")
        .select("position, position_label")
        .eq("modality", modality)
      if (error || !active || !data) return
      for (const row of data) {
        if (!row.position) continue
        if (catalogOptions.some((option) => option.value === row.position)) {
          continue
        }
        dbRows.push({
          value: row.position,
          label: row.position_label ?? row.position,
        })
      }
      if (dbRows.length > 0) setOptions([...catalogOptions, ...dbRows])
    })()
    return () => {
      active = false
    }
  }, [modality])

  return options
}
