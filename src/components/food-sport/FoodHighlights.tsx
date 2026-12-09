// GOPLAY FOOD SPORT — F2: Highlights sem conteúdo fictício.
// O espaço visual é preservado, mas nesta etapa NÃO há fonte de dados real
// para destaques (não existe coluna/tabela de highlight na F1). Enquanto isso
// não existir, nada é apresentado como se fosse real.
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).

export interface FoodHighlightItem {
  id: string
  title: string
  label: string
  image: string
}

export function FoodHighlights({ items }: { items: FoodHighlightItem[] }) {
  if (items.length === 0) {
    return null
  }

  return (
    <div className="py-4">
      <div className="px-4 mb-3 flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
          Highlights
          <div className="h-px flex-1 bg-border/50 ml-2" />
        </h2>
      </div>
      <div className="flex w-max space-x-3 pb-4 px-4 overflow-x-auto">
        {items.map((item) => (
          <div
            key={item.id}
            className="w-[140px] md:w-[160px] flex-shrink-0 overflow-hidden border-none shadow-sm rounded-xl group hover:shadow-md transition-all duration-300"
          >
            <div className="h-28 relative overflow-hidden">
              <img
                src={item.image}
                alt={item.title}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-2 left-2 right-2">
                <p className="text-white text-[10px] font-bold leading-tight break-words whitespace-normal line-clamp-2 drop-shadow-md">
                  {item.label}
                </p>
              </div>
            </div>
            <div className="p-2 bg-secondary/20 rounded-b-xl">
              <p className="text-[10px] font-semibold text-primary truncate">
                {item.title}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
