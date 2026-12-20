import { defineStore } from 'pinia'
import { ref } from 'vue'

export const VALID_PAGES = [
  'PROSPECT',
  'QUOTES',
  'MSGS',
  'SETTINGS',
  'CENSUS',
  'PROPOSALS',
  'DASHBOARD'
] as const

export type ValidPage = (typeof VALID_PAGES)[number]

export const appPageStore = defineStore('appPageStore', () => {
  const page = ref<ValidPage>('DASHBOARD')

  const setPage = (code: ValidPage) => {
    page.value = code
  }

  return { page, setPage }
})
