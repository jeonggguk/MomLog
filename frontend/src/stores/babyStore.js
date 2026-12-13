import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as settingsService from '../services/settingsService.js'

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
    await loadPhoto(data.hasProfileImage)
  }

  async function save(patch) {
    const next = await settingsService.updateBaby(patch)
    profile.value = { ...profile.value, ...next }
    return profile.value
  }

  async function savePhoto(image, fileName) {
    const next = await settingsService.uploadPhoto(image, fileName)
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
