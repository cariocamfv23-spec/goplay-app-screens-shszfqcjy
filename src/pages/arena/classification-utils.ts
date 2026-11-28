// Arena Go 3.5-C: utilidades de honestidade editorial da classificação.
// Um artigo só exibe categoria/gênero/nível quando a fonte realmente informou —
// nunca inventamos classificação ("A classificar" / "Não informado").
import { UNCLASSIFIED, GENDER_NOT_INFORMED } from "@/types/arena-taxonomy"
import type { NewsArticleClassification } from "@/types/arena-taxonomy"
import type { NewsArticle } from "@/types/arena"

/** Artigo do banco com as colunas de classificação (3.5-C) preenchidas ou não */
export type ClassifiedNewsArticle = NewsArticle & Partial<NewsArticleClassification>

export function isUnclassifiedArea(
  article: Pick<ClassifiedNewsArticle, "area">,
): boolean {
  return !article.area || article.area === UNCLASSIFIED
}

export interface ClassificationChip {
  kind: "gender" | "age" | "level" | "division"
  value: string
}

/** Chips SOMENTE com valores realmente informados pela fonte/redação */
export function classificationChips(
  article: ClassifiedNewsArticle,
): ClassificationChip[] {
  const chips: ClassificationChip[] = []
  if (
    article.gender &&
    article.gender !== GENDER_NOT_INFORMED &&
    article.gender !== UNCLASSIFIED
  ) {
    chips.push({ kind: "gender", value: article.gender })
  }
  if (article.age_category && article.age_category !== UNCLASSIFIED) {
    chips.push({ kind: "age", value: article.age_category })
  }
  if (article.level && article.level !== UNCLASSIFIED) {
    chips.push({ kind: "level", value: article.level })
  }
  if (article.division) {
    chips.push({ kind: "division", value: article.division })
  }
  return chips
}
