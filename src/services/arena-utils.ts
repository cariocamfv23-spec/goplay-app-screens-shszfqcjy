// Helpers compartilhados do Arena Go (sem lógica de domínio).
export function errMessage(error: unknown): string {
  if (!error) return "Erro desconhecido"
  if (typeof error === "string") return error
  if (typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message)
  }
  return "Erro ao processar requisição"
}
