// Central de Oportunidades — Onda 2 — controles de formulário compartilhados
// dos formulários de procura (posição por modalidade com opção personalizada).
import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Check, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"

export interface PositionOption {
  value: string
  label: string
}

/**
 * Autocomplete de posição: lista do catálogo da modalidade + campo livre
 * "Outra função…" para funções personalizadas. Quando value === "personalizada"
 * o campo de texto livre fica habilitado.
 */
export function SportPositionAutocomplete(props: {
  id: string
  label: string
  modalidade: string
  options: readonly PositionOption[]
  value: string
  otherValue: string
  onValueChange: (value: string) => void
  onOtherChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const isCustom = props.value === "personalizada"
  const selected = useMemo(
    () => props.options.find((option) => option.value === props.value),
    [props.options, props.value],
  )

  return (
    <div className="space-y-1.5">
      <Label htmlFor={props.id}>{props.label}</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={props.id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between font-normal"
          >
            <span
              className={cn(
                "truncate",
                !selected && !isCustom && "text-muted-foreground",
              )}
            >
              {selected
                ? selected.label
                : isCustom
                  ? "Função personalizada"
                  : "Selecione…"}
            </span>
            <ChevronsUpDown className="h-4 w-4 opacity-50" aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[min(22rem,90vw)] p-0" align="start">
          <Command>
            <CommandInput placeholder="Buscar posição…" />
            <CommandList>
              <CommandEmpty>Nenhuma posição encontrada.</CommandEmpty>
              <CommandGroup>
                {props.options.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={option.label}
                    onSelect={() => {
                      props.onValueChange(option.value)
                      props.onOtherChange("")
                      setOpen(false)
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        props.value === option.value
                          ? "opacity-100"
                          : "opacity-0",
                      )}
                      aria-hidden="true"
                    />
                    {option.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      <button
        type="button"
        className="text-xs text-amber-300/90 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
        onClick={() => {
          if (isCustom) {
            props.onValueChange("")
            props.onOtherChange("")
          } else {
            props.onValueChange("personalizada")
          }
        }}
      >
        {isCustom
          ? "← voltar para posições da modalidade"
          : "Não achou? Descrever outra função…"}
      </button>
      {isCustom && (
        <Input
          value={props.otherValue}
          onChange={(e) => props.onOtherChange(e.target.value)}
          placeholder="Ex: levantador-oposto, batedor de faltas…"
          maxLength={80}
        />
      )}
      {props.modalidade ? null : (
        <Badge variant="outline" className="hidden">
          {props.modalidade}
        </Badge>
      )}
    </div>
  )
}
