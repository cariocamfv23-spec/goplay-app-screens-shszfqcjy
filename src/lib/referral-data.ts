export type ReferralStatus = "sent" | "downloaded" | "registered"

export interface Referral {
  id: string
  name: string
  avatar: string
  status: ReferralStatus
  date: string
  pointsEarned?: number
  bonusApplied?: string
}

export interface Promotion {
  id: string
  title: string
  description: string
  startDate: string
  endDate: string
  bonusPoints: number
  color: string
  icon?: string
}

// Helper to get dates relative to now for demo purposes
const now = new Date()
const fiveDaysAgo = new Date(now)
fiveDaysAgo.setDate(now.getDate() - 5)
const tenDaysFromNow = new Date(now)
tenDaysFromNow.setDate(now.getDate() + 10)

// Mocks fictícios eliminados na Etapa 2.2 MyPoints Real
export const mockPromotions: Promotion[] = []
export const mockReferrals: Referral[] = []
