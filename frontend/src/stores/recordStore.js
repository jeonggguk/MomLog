import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as recordService from '../services/recordService.js'
import { confirmDialog, toast } from '../composables/useFeedback.js'
import { recordSummary } from '../utils/recordUtils.js'

export const useRecordStore = defineStore('records', () => {
  const refreshers = new Set()

  const todayBundle = ref(null)
  const todayStats = ref(null)
  const loadingToday = ref(false)

  function onRefresh(listener) {
    refreshers.add(listener)
    return () => refreshers.delete(listener)
  }

  function publish() {
    refreshers.forEach((listener) => listener())
  }

  function tagDay(day) {
    return {
      ...day,
      records: (day.records || []).map((record) => ({ ...record, fileDate: day.date })),
      carryoverSleep: (day.carryoverSleep || []).map((record) => ({
        ...record,
        fileDate: record.sourceDate,
      })),
    }
  }

  async function loadToday(date, statsLoader, silent = false) {
    if (!silent) loadingToday.value = true
    try {
      const [day, stats] = await Promise.all([
        recordService.fetchDay(date),
        statsLoader(date),
      ])
      todayBundle.value = tagDay(day)
      todayStats.value = stats
    } finally {
      if (!silent) loadingToday.value = false
    }
  }

  async function create(payload) {
    const result = await recordService.createRecord(payload)
    publish()
    return result
  }

  async function update(date, id, payload) {
    const result = await recordService.updateRecord(date, id, payload)
    publish()
    return result
  }

  async function remove(record) {
    const accepted = await confirmDialog({
      title: '이 기록을 지울까요?',
      message: `${recordSummary(record)} 기록을 지우면 되돌릴 수 없습니다.`,
      confirmLabel: '지우기',
    })
    if (!accepted) return false
    await recordService.deleteRecord(record.fileDate, record.id)
    toast('기록을 지웠어요')
    publish()
    return true
  }

  return {
    todayBundle,
    todayStats,
    loadingToday,
    onRefresh,
    publish,
    tagDay,
    loadToday,
    create,
    update,
    remove,
  }
})
