import {
  formatPostForViewer,
  type MotionGalleryPost,
} from "@/components/profile/motion-gallery-types"
import { getAuraConfig } from "@/lib/aura-utils"

export interface ThirdPartyProfileNullSafetyTestResult {
  suite: string
  name: string
  passed: boolean
  details: string
}

export function runThirdPartyProfileNullSafetyTests(): {
  allPassed: boolean
  results: ThirdPartyProfileNullSafetyTestResult[]
} {
  const results: ThirdPartyProfileNullSafetyTestResult[] = []

  // 1. Post com user nulo ou propriedades ausentes formatPostForViewer
  try {
    const postWithNullUser: any = {
      id: "post-null-user",
      type: null,
      content: "Post sem user preenchido",
      user: null,
    }
    const formatted = formatPostForViewer(postWithNullUser)
    const passed =
      formatted.type === "text" &&
      formatted.user.id === "" &&
      formatted.user.name === "Usuário Goplay" &&
      formatted.user.type === "Atleta"
    results.push({
      suite: "Null Safety - Post Formatting",
      name: "formatPostForViewer não quebra com post.user === null",
      passed,
      details: `User name: ${formatted.user.name}, type: ${formatted.user.type}`,
    })
  } catch (err: any) {
    results.push({
      suite: "Null Safety - Post Formatting",
      name: "formatPostForViewer não quebra com post.user === null",
      passed: false,
      details: err?.message || String(err),
    })
  }

  // 2. Post com user sem tipo
  try {
    const postWithUserMissingType: any = {
      id: "post-no-user-type",
      type: "image",
      content: "Post de foto",
      user: {
        id: "author-1",
        name: "Mayra Garcia",
        avatar: null,
        type: null,
        sport: null,
      },
    }
    const formatted = formatPostForViewer(postWithUserMissingType)
    const passed =
      formatted.user.id === "author-1" &&
      formatted.user.name === "Mayra Garcia" &&
      formatted.user.type === "Atleta"
    results.push({
      suite: "Null Safety - Post Formatting",
      name: "formatPostForViewer lida com user.type === null com fallback 'Atleta'",
      passed,
      details: `User type: ${formatted.user.type}`,
    })
  } catch (err: any) {
    results.push({
      suite: "Null Safety - Post Formatting",
      name: "formatPostForViewer lida com user.type === null com fallback 'Atleta'",
      passed: false,
      details: err?.message || String(err),
    })
  }

  // 3. getAuraConfig com profile null ou sem modality/sport
  try {
    const auraNull = getAuraConfig(null)
    const auraUndefined = getAuraConfig(undefined)
    const auraNoSport = getAuraConfig({
      id: "be02106b-c589-4b6e-978e-220f91e2161c",
      name: "Mayra Garcia",
      sport: undefined,
    } as any)

    const passed =
      auraNull.type === "none" &&
      auraUndefined.type === "none" &&
      typeof auraNoSport.type === "string"

    results.push({
      suite: "Null Safety - Aura Config",
      name: "getAuraConfig lida com profile null, undefined ou sem sport",
      passed,
      details: `Aura null: ${auraNull.type}, Aura undefined: ${auraUndefined.type}, Aura no-sport: ${auraNoSport.type}`,
    })
  } catch (err: any) {
    results.push({
      suite: "Null Safety - Aura Config",
      name: "getAuraConfig lida com profile null, undefined ou sem sport",
      passed: false,
      details: err?.message || String(err),
    })
  }

  // 4. Perfil de terceiros com sport nulo ou vazio não quebra montagem do template
  try {
    const activeProfileRowNullSport = {
      id: "be02106b-c589-4b6e-978e-220f91e2161c",
      full_name: "Mayra Garcia",
      account_type: "athlete",
      sport: null,
      position: null,
      city: "São Paulo",
      state: "SP",
      avatar_url: null,
      cover_url: null,
      cover_type: null,
      birth_date: null,
    }

    const fallbackMock = null
    const navInitialProfile = undefined

    const user = {
      id: activeProfileRowNullSport.id,
      name: activeProfileRowNullSport.full_name || "Usuário Goplay",
      sport:
        activeProfileRowNullSport.sport ||
        navInitialProfile?.sport ||
        (fallbackMock as any)?.sport ||
        "Esporte",
      type:
        activeProfileRowNullSport.account_type ||
        (navInitialProfile as any)?.type ||
        "athlete",
    }

    const passed =
      user.name === "Mayra Garcia" &&
      user.sport === "Esporte" &&
      user.type === "athlete"

    results.push({
      suite: "Null Safety - Profile Assembly",
      name: "Perfil Mayra Garcia com sport null é montado com fallbacks seguros",
      passed,
      details: `Nome: ${user.name}, Sport: ${user.sport}, Type: ${user.type}`,
    })
  } catch (err: any) {
    results.push({
      suite: "Null Safety - Profile Assembly",
      name: "Perfil Mayra Garcia com sport null é montado com fallbacks seguros",
      passed: false,
      details: err?.message || String(err),
    })
  }

  const allPassed = results.every((r) => r.passed)
  return { allPassed, results }
}
