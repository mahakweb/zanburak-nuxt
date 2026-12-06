import { defineStore } from 'pinia'
import axiosInstance from '@/store/axiosInstance'

const COUNT_TTL_MS = 2 * 60 * 1000

export const useAdminCoursePublishStore = defineStore('adminCoursePublish', {
    state: () => ({
        pendingCount: 0,
        lastFetchedAt: 0,
    }),
    actions: {
        async fetchPendingCount(force = false) {
            if (!force && this.lastFetchedAt && Date.now() - this.lastFetchedAt < COUNT_TTL_MS) {
                return
            }
            try {
                const response = await axiosInstance.get('/admin/course/publish-requests/count')
                if (response.data && response.data.message === 'Success') {
                    this.pendingCount = response.data.count || 0
                    this.lastFetchedAt = Date.now()
                }
            } catch {
                this.pendingCount = 0
            }
        },
        setPendingCount(count) {
            this.pendingCount = Math.max(0, Number(count) || 0)
        },
        decreasePending() {
            if (this.pendingCount > 0) this.pendingCount -= 1
        },
        increasePending() {
            this.pendingCount += 1
        },
    },
})
