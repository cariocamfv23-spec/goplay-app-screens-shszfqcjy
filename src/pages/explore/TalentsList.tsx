import { useState, useEffect, useCallback, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Search,
  Filter,
  Trophy,
  Star,
  Users,
  Loader2,
  MapPin,
  X,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react"
import { type ProfileData } from "@/lib/data"
import { TalentUnlockDrawer } from "@/components/TalentUnlockDrawer"
import { searchService } from "@/services/search"
import type { PublicProfileItem } from "@/services/profiles"
import { useNavigate } from "react-router-dom"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { supabase } from "@/lib/supabase/client"

interface FilterOptions {
  sports: string[]
  positions: string[]
  cities: string[]
  states: string[]
}

const ALL_VALUE = "__all__"

export default function TalentsList() {
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [selectedTalent, setSelectedTalent] = useState<ProfileData | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false)

  // Filters state
  const [selectedSport, setSelectedSport] = useState<string>(ALL_VALUE)
  const [selectedPosition, setSelectedPosition] = useState<string>(ALL_VALUE)
  const [selectedCity, setSelectedCity] = useState<string>(ALL_VALUE)
  const [selectedState, setSelectedState] = useState<string>(ALL_VALUE)

  // Options audited from public.profiles
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({
    sports: ["Futebol", "Basquete", "Vôlei", "Natação", "Judô"],
    positions: ["Atacante", "Meio-campista"],
    cities: ["São Paulo"],
    states: ["SP"],
  })

  const [realProfiles, setRealProfiles] = useState<PublicProfileItem[]>([])
  const [loading, setLoading] = useState(false)

  // Audit real options from database on mount to guarantee fresh lists
  useEffect(() => {
    let isMounted = true
    async function loadRealOptions() {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("sport, position, city, state")

        if (error || !data || !isMounted) return

        const sportsSet = new Set<string>()
        const positionsSet = new Set<string>()
        const citiesSet = new Set<string>()
        const statesSet = new Set<string>()

        data.forEach((row) => {
          if (row.sport && row.sport.trim()) sportsSet.add(row.sport.trim())
          if (row.position && row.position.trim())
            positionsSet.add(row.position.trim())
          if (row.city && row.city.trim()) citiesSet.add(row.city.trim())
          if (row.state && row.state.trim()) statesSet.add(row.state.trim())
        })

        if (isMounted) {
          setFilterOptions({
            sports: Array.from(sportsSet).sort(),
            positions: Array.from(positionsSet).sort(),
            cities: Array.from(citiesSet).sort(),
            states: Array.from(statesSet).sort(),
          })
        }
      } catch {
        // Fallback options kept
      }
    }
    loadRealOptions()
    return () => {
      isMounted = false
    }
  }, [])

  // Count active filters
  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (selectedSport !== ALL_VALUE) count++
    if (selectedPosition !== ALL_VALUE) count++
    if (selectedCity !== ALL_VALUE) count++
    if (selectedState !== ALL_VALUE) count++
    return count
  }, [selectedSport, selectedPosition, selectedCity, selectedState])

  // Fetch real talent profiles from Supabase with search + combined filters
  const loadTalents = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await searchService.searchProfiles({
        query: search,
        accountType: "all",
        sport: selectedSport !== ALL_VALUE ? selectedSport : undefined,
        position: selectedPosition !== ALL_VALUE ? selectedPosition : undefined,
        city: selectedCity !== ALL_VALUE ? selectedCity : undefined,
        state: selectedState !== ALL_VALUE ? selectedState : undefined,
        pageSize: 30,
      })
      setRealProfiles(data)
    } catch {
      setRealProfiles([])
    } finally {
      setLoading(false)
    }
  }, [search, selectedSport, selectedPosition, selectedCity, selectedState])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTalents()
    }, 300)
    return () => clearTimeout(timer)
  }, [loadTalents])

  const handleClearFilters = () => {
    setSelectedSport(ALL_VALUE)
    setSelectedPosition(ALL_VALUE)
    setSelectedCity(ALL_VALUE)
    setSelectedState(ALL_VALUE)
  }

  const handleClearAll = () => {
    setSearch("")
    handleClearFilters()
  }

  // Adapt real profiles into displayable cards
  const displayTalents: ProfileData[] = realProfiles.map((p) => {
    const name = p.full_name || "Usuário Goplay"
    const username = name.toLowerCase().replace(/\s+/g, "")
    return {
      id: p.id,
      name,
      username,
      avatar:
        p.avatar_url ||
        `https://img.usecurling.com/ppl/medium?seed=${p.id.slice(0, 4)}`,
      cover: "https://img.usecurling.com/p/800/300?q=sports%20stadium",
      sport:
        p.sport || (p.account_type === "club" ? "Clube Esportivo" : "Atleta"),
      position:
        p.position || (p.account_type === "coach" ? "Treinador" : "Goplay"),
      location: [p.city, p.state].filter(Boolean).join(", ") || "Brasil",
      bio: p.bio || "",
      type: p.account_type,
      rating: 4.9,
      stats: { matches: 0, mvp: 0 },
    }
  })

  const handleTalentClick = (talent: ProfileData) => {
    if (talent.id) {
      navigate(`/profile/${talent.id}`)
    } else {
      setSelectedTalent(talent)
      setIsDrawerOpen(true)
    }
  }

  return (
    <div className="min-h-screen bg-background pb-20 animate-fade-in">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur-xl border-b border-border/40 px-4 py-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Users className="h-6 w-6 text-primary" /> Scouts & Talentos
          </h1>
          <Button
            variant={activeFiltersCount > 0 ? "default" : "ghost"}
            size="sm"
            className="relative gap-1.5"
            onClick={() => setIsFilterSheetOpen(true)}
            aria-label="Abrir filtros de talentos"
          >
            <Filter className="h-4 w-4" />
            <span className="text-xs font-semibold">Filtros</span>
            {activeFiltersCount > 0 && (
              <span className="ml-1 h-5 w-5 rounded-full bg-primary-foreground text-primary text-[11px] font-bold flex items-center justify-center">
                {activeFiltersCount}
              </span>
            )}
          </Button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, esporte, posição ou clube..."
            className="pl-9 pr-9 bg-secondary border-none rounded-xl"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={() => setSearch("")}
              aria-label="Limpar texto da busca"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Active Filters Badges */}
        {activeFiltersCount > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-2 border-t border-border/40">
            <span className="text-[11px] font-medium text-muted-foreground mr-1">
              Filtros ativos:
            </span>
            {selectedSport !== ALL_VALUE && (
              <Badge
                variant="secondary"
                className="text-xs gap-1 pl-2 pr-1 py-0.5"
              >
                Esporte: {selectedSport}
                <button
                  type="button"
                  onClick={() => setSelectedSport(ALL_VALUE)}
                  className="hover:opacity-70"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}
            {selectedPosition !== ALL_VALUE && (
              <Badge
                variant="secondary"
                className="text-xs gap-1 pl-2 pr-1 py-0.5"
              >
                Posição: {selectedPosition}
                <button
                  type="button"
                  onClick={() => setSelectedPosition(ALL_VALUE)}
                  className="hover:opacity-70"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}
            {selectedCity !== ALL_VALUE && (
              <Badge
                variant="secondary"
                className="text-xs gap-1 pl-2 pr-1 py-0.5"
              >
                Cidade: {selectedCity}
                <button
                  type="button"
                  onClick={() => setSelectedCity(ALL_VALUE)}
                  className="hover:opacity-70"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}
            {selectedState !== ALL_VALUE && (
              <Badge
                variant="secondary"
                className="text-xs gap-1 pl-2 pr-1 py-0.5"
              >
                Estado: {selectedState}
                <button
                  type="button"
                  onClick={() => setSelectedState(ALL_VALUE)}
                  className="hover:opacity-70"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}
            <Button
              variant="link"
              size="sm"
              className="text-xs h-6 px-1 text-muted-foreground hover:text-primary"
              onClick={handleClearFilters}
            >
              Limpar todos
            </Button>
          </div>
        )}
      </div>

      <div className="p-4 space-y-6">
        {/* Intro Banner */}
        <div className="bg-gradient-to-r from-indigo-900 to-primary rounded-xl p-5 text-white shadow-lg relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="font-bold text-lg mb-1">
              Área do Recrutador & Talentos
            </h2>
            <p className="text-xs text-white/80 max-w-[80%]">
              Encontre atletas, clubes e treinadores cadastrados na plataforma.
              Clique para abrir o perfil público.
            </p>
          </div>
          <Trophy className="absolute -right-4 -bottom-4 w-24 h-24 text-white/10 rotate-12" />
        </div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold">Atletas em Destaque</h2>
            {displayTalents.length > 0 && (
              <Badge
                variant="outline"
                className="text-xs bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
              >
                {displayTalents.length}{" "}
                {displayTalents.length === 1 ? "perfil real" : "perfis reais"}
              </Badge>
            )}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : displayTalents.length === 0 ? (
            /* Professional Empty State - No Mocks */
            <div className="text-center py-12 px-6 bg-secondary/20 rounded-2xl border border-dashed border-border/80 space-y-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center">
                <Search className="h-6 w-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="font-bold text-base text-foreground">
                  Nenhum talento encontrado
                </h3>
                <p className="text-xs text-muted-foreground">
                  {search && activeFiltersCount > 0
                    ? `Não encontramos perfis para a busca "${search}" com os filtros selecionados.`
                    : search
                      ? `Não encontramos perfis correspondentes ao termo "${search}".`
                      : activeFiltersCount > 0
                        ? "Não há perfis cadastrados que correspondam a todos os filtros selecionados."
                        : "Nenhum perfil público de talento está disponível no momento."}
                </p>
              </div>

              {(search || activeFiltersCount > 0) && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    onClick={handleClearAll}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Limpar busca e filtros
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {displayTalents.map((talent) => (
                <Card
                  key={talent.id}
                  className="overflow-hidden border-none shadow-md hover:shadow-lg transition-all cursor-pointer active:scale-[0.99]"
                  onClick={() => handleTalentClick(talent)}
                >
                  <CardContent className="p-0 flex">
                    {/* Left Side Image */}
                    <div className="w-28 relative">
                      <img
                        src={talent.avatar}
                        alt={talent.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 left-2">
                        <Badge className="bg-black/60 hover:bg-black/70 backdrop-blur-sm border-none text-[10px] h-5">
                          {talent.sport}
                        </Badge>
                      </div>
                    </div>

                    {/* Right Side Content */}
                    <div className="flex-1 p-3 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start">
                          <h3 className="font-bold text-sm leading-tight">
                            {talent.name}
                          </h3>
                          <div className="flex items-center gap-1 text-xs font-bold text-gold">
                            <Star className="h-3 w-3 fill-current" />
                            {talent.rating}
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {talent.position}{" "}
                          {talent.age ? `• ${talent.age} anos` : ""}
                        </p>
                        {talent.location && (
                          <p className="text-[11px] text-muted-foreground/80 flex items-center gap-1 mt-1">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="truncate">{talent.location}</span>
                          </p>
                        )}
                        <div className="flex gap-2 mt-2 text-[10px] text-muted-foreground">
                          {talent.height && (
                            <span className="bg-secondary px-1.5 py-0.5 rounded">
                              {talent.height}
                            </span>
                          )}
                          {talent.weight && (
                            <span className="bg-secondary px-1.5 py-0.5 rounded">
                              {talent.weight}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-3 pt-2 border-t border-border/50">
                        <div className="text-[10px]">
                          <span className="font-bold">
                            {talent.stats?.matches || 0}
                          </span>{" "}
                          Jogos
                        </div>
                        <Button
                          size="sm"
                          className="h-7 text-xs px-3 bg-indigo-600 hover:bg-indigo-700"
                        >
                          Ver Perfil
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Filter Sheet */}
      <Sheet open={isFilterSheetOpen} onOpenChange={setIsFilterSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md flex flex-col">
          <SheetHeader className="text-left pb-4 border-b border-border/40">
            <SheetTitle className="flex items-center gap-2">
              <SlidersHorizontal className="h-5 w-5 text-primary" /> Filtros de
              Talentos
            </SheetTitle>
            <SheetDescription className="text-xs">
              Refine a busca por modalidade, posição, cidade ou estado com dados
              reais da plataforma.
            </SheetDescription>
          </SheetHeader>

          <div className="py-6 space-y-5 flex-1 overflow-y-auto">
            {/* Modalidade (Sport) */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold">
                Modalidade / Esporte
              </Label>
              <Select
                value={selectedSport}
                onValueChange={(val) => setSelectedSport(val)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Todas as modalidades" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUE}>
                    Todas as modalidades
                  </SelectItem>
                  {filterOptions.sports.map((sport) => (
                    <SelectItem key={sport} value={sport}>
                      {sport}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Posição (Position) */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold">Posição</Label>
              <Select
                value={selectedPosition}
                onValueChange={(val) => setSelectedPosition(val)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Todas as posições" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUE}>Todas as posições</SelectItem>
                  {filterOptions.positions.map((pos) => (
                    <SelectItem key={pos} value={pos}>
                      {pos}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Cidade (City) */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold">Cidade</Label>
              <Select
                value={selectedCity}
                onValueChange={(val) => setSelectedCity(val)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Todas as cidades" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUE}>Todas as cidades</SelectItem>
                  {filterOptions.cities.map((city) => (
                    <SelectItem key={city} value={city}>
                      {city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Estado (State) */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold">Estado (UF)</Label>
              <Select
                value={selectedState}
                onValueChange={(val) => setSelectedState(val)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Todos os estados" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUE}>Todos os estados</SelectItem>
                  {filterOptions.states.map((st) => (
                    <SelectItem key={st} value={st}>
                      {st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <SheetFooter className="pt-4 border-t border-border/40 flex-col sm:flex-col gap-2">
            <Button
              className="w-full"
              onClick={() => setIsFilterSheetOpen(false)}
            >
              Aplicar Filtros
            </Button>
            {activeFiltersCount > 0 && (
              <Button
                variant="outline"
                className="w-full"
                onClick={handleClearFilters}
              >
                Limpar Filtros
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <TalentUnlockDrawer
        athlete={selectedTalent}
        open={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
      />
    </div>
  )
}
