import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  CheckCircle2,
  Plus,
  FileText,
  Trash2,
  Award,
  Loader2,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { usePassportStore } from "@/stores/usePassportStore"
import { toast } from "sonner"
import { useState } from "react"

interface CertificationsProps {
  athleteId?: string
  isOwner?: boolean
}

export function Certifications({
  athleteId,
  isOwner = false,
}: CertificationsProps) {
  const { certifications, addCertification, removeCertification, loading } =
    usePassportStore()
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  // Form state
  const [name, setName] = useState("")
  const [issuer, setIssuer] = useState("")
  const [date, setDate] = useState("")
  const [expiry, setExpiry] = useState("")
  const [credentialId, setCredentialId] = useState("")

  const resetForm = () => {
    setName("")
    setIssuer("")
    setDate("")
    setExpiry("")
    setCredentialId("")
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !issuer.trim()) {
      toast.error("Preencha o nome do certificado e a instituição emissora.")
      return
    }
    if (!athleteId) {
      toast.error("Usuário não identificado.")
      return
    }

    setSaving(true)
    try {
      await addCertification(athleteId, {
        name: name.trim(),
        issuer: issuer.trim(),
        date: date.trim() || new Date().toLocaleDateString("pt-BR"),
        expiry: expiry.trim() || undefined,
        credentialId: credentialId.trim() || undefined,
        verified: false,
      })
      toast.success("Certificação adicionada ao passaporte!")
      resetForm()
      setIsAddOpen(false)
    } catch (err: any) {
      toast.error(err?.message || "Erro ao adicionar certificação.")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await removeCertification(id)
      toast.success("Certificação removida.")
    } catch (err: any) {
      toast.error(err?.message || "Erro ao remover certificação.")
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center px-1">
        <div>
          <h3 className="font-bold text-lg">Certificações</h3>
          <p className="text-xs text-muted-foreground">
            Registros federativos, cursos e atestados.
          </p>
        </div>
        {isOwner && (
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1 font-semibold"
            onClick={() => setIsAddOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" /> Adicionar
          </Button>
        )}
      </div>

      <div className="space-y-3">
        {loading && certifications.length === 0 ? (
          <div className="flex items-center justify-center py-10 text-muted-foreground gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span className="text-xs">Carregando certificações...</span>
          </div>
        ) : certifications.length === 0 ? (
          <div className="text-center py-10 px-4 text-muted-foreground text-sm border-2 border-dashed rounded-xl bg-muted/20">
            <Award className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="font-medium text-foreground text-sm">
              Nenhuma certificação adicionada
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {isOwner
                ? "Cadastre registros em federações, cursos ou certificações técnicas."
                : "Este atleta ainda não possui certificações cadastradas."}
            </p>
            {isOwner && (
              <Button
                size="sm"
                className="mt-4 gap-1.5 font-semibold text-xs"
                onClick={() => setIsAddOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" /> Adicionar Certificação
              </Button>
            )}
          </div>
        ) : (
          certifications.map((cert) => (
            <Card
              key={cert.id}
              className="border border-border/50 shadow-sm group"
            >
              <CardContent className="p-4 flex items-start gap-3">
                <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="font-bold text-sm truncate pr-2 text-foreground">
                      {cert.name}
                    </h4>
                    <div className="flex items-center gap-2">
                      {cert.verified && (
                        <span
                          title="Certificado Verificado"
                          className="inline-flex"
                        >
                          <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                        </span>
                      )}
                      {isOwner && (
                        <button
                          onClick={() => handleDelete(cert.id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-red-500 p-1"
                          aria-label="Excluir certificado"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">
                    {cert.issuer}
                  </p>
                  <div className="flex flex-wrap gap-2 text-[10px]">
                    {cert.date && (
                      <Badge variant="secondary" className="font-normal">
                        Emitido: {cert.date}
                      </Badge>
                    )}
                    {cert.expiry && (
                      <Badge variant="outline" className="font-normal">
                        Válido até: {cert.expiry}
                      </Badge>
                    )}
                    {cert.credentialId && (
                      <span className="text-muted-foreground self-center font-mono">
                        ID: {cert.credentialId}
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Modal Adicionar Certificação */}
      {isOwner && (
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Adicionar Certificação</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-3 mt-2">
              <div className="space-y-1">
                <Label htmlFor="cert-name" className="text-xs">
                  Nome do Certificado / Registro *
                </Label>
                <Input
                  id="cert-name"
                  placeholder="Ex: Registro Federativo - FPF"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="cert-issuer" className="text-xs">
                  Instituição Emissora *
                </Label>
                <Input
                  id="cert-issuer"
                  placeholder="Ex: Federação Paulista de Futebol"
                  value={issuer}
                  onChange={(e) => setIssuer(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="cert-date" className="text-xs">
                    Data de Emissão
                  </Label>
                  <Input
                    id="cert-date"
                    placeholder="Ex: 01/01/2025"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="cert-expiry" className="text-xs">
                    Validade (se houver)
                  </Label>
                  <Input
                    id="cert-expiry"
                    placeholder="Ex: 01/01/2026"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="cert-code" className="text-xs">
                  Código de Autenticidade / Credencial
                </Label>
                <Input
                  id="cert-code"
                  placeholder="Ex: FPF-2025-0912"
                  value={credentialId}
                  onChange={(e) => setCredentialId(e.target.value)}
                />
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddOpen(false)}
                  disabled={saving}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Salvar Certificação
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
