import { createRouter, createWebHistory } from 'vue-router'
import CalendarPage from '../pages/CalendarPage.vue'
import DailyRecordsPage from '../pages/DailyRecordsPage.vue'
import DashboardPage from '../pages/DashboardPage.vue'
import GrowthPage from '../pages/GrowthPage.vue'
import RecordPage from '../pages/RecordPage.vue'
import SettingsPage from '../pages/SettingsPage.vue'
import StatisticsPage from '../pages/StatisticsPage.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'dashboard', component: DashboardPage },
    { path: '/record', name: 'record', component: RecordPage },
    { path: '/daily/:date?', name: 'daily', component: DailyRecordsPage },
    { path: '/growth', name: 'growth', component: GrowthPage },
    { path: '/calendar', name: 'calendar', component: CalendarPage },
    { path: '/statistics', name: 'statistics', component: StatisticsPage },
    { path: '/settings', name: 'settings', component: SettingsPage },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    return { top: 0 }
  },
})

export default router
