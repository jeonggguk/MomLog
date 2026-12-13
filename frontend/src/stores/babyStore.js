import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as settingsService from '../services/settingsService.js'

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light'
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#161226' : '#f4f1fb')
}

export const useBabyStore = defineStore('baby', () => {
  const profile = ref(null)
  const photoUrl = ref('')

  async function loadPhoto(hasImage) {
    if (photoUrl.value) URL.revokeObjectURL(photoUrl.value)
    photoUrl.value = ''
    if (!hasImage) return
    photoUrl.value = await settingsService.fetchPhotoUrl()
  }

  async function load() {
    const data = await settingsService.fetchBaby()
    profile.value = data
    applyTheme(data.theme)
    await loadPhoto(data.hasProfileImage)
  }

  async function save(patch) {
    const next = await settingsService.updateBaby(patch)
    profile.value = { ...profile.value, ...next }
    applyTheme(next.theme)
    return profile.value
  }

  async function savePhoto(image) {
    const next = await settingsService.uploadPhoto(image)
    profile.value = { ...profile.value, ...next }
    await loadPhoto(true)
  }

  async function removePhoto() {
    const next = await settingsService.deletePhoto()
    profile.value = { ...profile.value, ...next }
    await loadPhoto(false)
  }

  return { profile, photoUrl, load, save, savePhoto, removePhoto }
})
