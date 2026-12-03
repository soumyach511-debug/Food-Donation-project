import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createInitialRescueState } from '../data/rescueSeed'
import { assessUrgency } from '../lib/rescueEngine'
import {
  AllocateDistributionInput,
  applyAllocateDistribution,
  applyAssignDistributionVolunteer,
  applyAssignVolunteerToRequest,
  applyRespondNgoRequest,
  applyScanDeadlineAlerts,
  applySubmitFoodRequest,
  applySubmitNgoRequest,
  applyUpdateCollectionStatus,
  applyUpdateDistributionStatus,
  applyUpdateRequestStatus,
  NewFoodRequestInput,
} from '../lib/rescueTransitions'
import { isSupabaseConfigured, subscribeToSupabaseRescueChanges } from '../lib/supabase'
import type { CollectionStatus, DistributionStatus, RescueState } from '../types'

const STORAGE_KEY = 'foodbridge_rescue_state_v1'
const CHANNEL_NAME = 'foodbridge_rescue_sync'

export interface ControlCentreStats {
  totalIncomingRequests: number
  pendingRequests: number
  urgentRequests: number
  acceptedRequests: number
  volunteersAssigned: number
  foodCollectedKg: number
  foodAwaitingDistributionKg: number
  foodDistributedKg: number
  totalBeneficiariesHelped: number
}

interface RescueContextValue {
  state: RescueState
  stats: ControlCentreStats
  realtimeMode: 'sse+broadcast' | 'supabase+sse' | 'local-sync'
  submitFoodRequest: (input: NewFoodRequestInput) => Promise<void>
  acceptFoodRequest: (requestId: string) => Promise<void>
  declineFoodRequest: (requestId: string) => Promise<void>
  assignVolunteerToRequest: (requestId: string, volunteerId: string) => Promise<void>
  updateCollectionStatus: (collectionId: string, status: CollectionStatus) => Promise<void>
  allocateDistribution: (input: AllocateDistributionInput) => Promise<void>
  assignDistributionVolunteer: (distributionId: string, volunteerId: string) => Promise<void>
  updateDistributionStatus: (
    distributionId: string,
    status: DistributionStatus,
    beneficiariesServed?: number,
  ) => Promise<void>
  markNotificationRead: (id?: string) => Promise<void>
  submitNgoRequest: (input: {
    requestId: string
    ngoName: string
    requestedKg: number
    beneficiaries: number
  }) => Promise<void>
  respondNgoRequest: (ngoRequestId: string, decision: 'Approved' | 'Declined') => Promise<void>
  resetDemoData: () => void
}

const RescueContext = createContext<RescueContextValue | null>(null)

function loadInitialLocalState(): RescueState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as RescueState
      if (parsed && Array.isArray(parsed.requests) && Array.isArray(parsed.inventory)) {
        return parsed
      }
    }
  } catch {
    // ignore storage errors
  }
  return createInitialRescueState()
}

export function RescueProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<RescueState>(() => applyScanDeadlineAlerts(loadInitialLocalState()))
  const [sseConnected, setSseConnected] = useState(false)
  const channelRef = useRef<BroadcastChannel | null>(null)

  const persistAndBroadcastLocal = useCallback((next: RescueState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // ignore quota errors
    }
    try {
      channelRef.current?.postMessage({ type: 'SYNC_STATE', state: next })
    } catch {
      // ignore channel errors
    }
  }, [])

  const applyLocalTransition = useCallback(
    (updater: (prev: RescueState) => RescueState) => {
      setState(prev => {
        const updated = applyScanDeadlineAlerts(updater(prev))
        persistAndBroadcastLocal(updated)
        return updated
      })
    },
    [persistAndBroadcastLocal],
  )

  const syncWithApi = useCallback(
    async (url: string, options: RequestInit) => {
      try {
        const res = await fetch(url, {
          headers: { 'Content-Type': 'application/json' },
          ...options,
        })
        if (res.ok) {
          const serverState = (await res.json()) as RescueState
          if (serverState && Array.isArray(serverState.requests)) {
            const scanned = applyScanDeadlineAlerts(serverState)
            setState(scanned)
            persistAndBroadcastLocal(scanned)
          }
        }
      } catch {
        // Express API optional when running frontend-only; local + BroadcastChannel remains authoritative
      }
    },
    [persistAndBroadcastLocal],
  )

  // BroadcastChannel + storage event cross-tab real-time sync
  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME)
      channelRef.current = ch
      ch.onmessage = event => {
        if (event.data?.type === 'SYNC_STATE' && event.data?.state) {
          setState(event.data.state)
        }
      }
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as RescueState
          setState(parsed)
        } catch {
          // ignore
        }
      }
    }
    window.addEventListener('storage', onStorage)

    return () => {
      window.removeEventListener('storage', onStorage)
      channelRef.current?.close()
      channelRef.current = null
    }
  }, [])

  // Express SSE real-time stream
  useEffect(() => {
    let eventSource: EventSource | null = null
    let cancelled = false

    const initApi = async () => {
      try {
        const res = await fetch('/api/rescue/state')
        if (!res.ok) return
        const serverState = (await res.json()) as RescueState
        if (!cancelled && serverState && Array.isArray(serverState.requests)) {
          const scanned = applyScanDeadlineAlerts(serverState)
          setState(scanned)
          persistAndBroadcastLocal(scanned)
        }
        if (!cancelled && typeof EventSource !== 'undefined') {
          eventSource = new EventSource('/api/rescue/stream')
          eventSource.onopen = () => setSseConnected(true)
          eventSource.onmessage = evt => {
            try {
              const incoming = JSON.parse(evt.data) as RescueState
              if (incoming && Array.isArray(incoming.requests)) {
                const scanned = applyScanDeadlineAlerts(incoming)
                setState(scanned)
                persistAndBroadcastLocal(scanned)
              }
            } catch {
              // ignore malformed SSE payload
            }
          }
          eventSource.onerror = () => {
            setSseConnected(false)
          }
        }
      } catch {
        setSseConnected(false)
      }
    }

    initApi()

    return () => {
      cancelled = true
      eventSource?.close()
    }
  }, [persistAndBroadcastLocal])

  // Supabase Realtime channel subscription when configured
  useEffect(() => {
    if (!isSupabaseConfigured) return
    const unsub = subscribeToSupabaseRescueChanges(() => {
      syncWithApi('/api/rescue/state', { method: 'GET' })
    })
    return unsub
  }, [syncWithApi])

  // Automatic deadline-approaching alert scanner every 30s
  useEffect(() => {
    const timer = window.setInterval(() => {
      setState(prev => {
        const next = applyScanDeadlineAlerts(prev)
        if (next !== prev) persistAndBroadcastLocal(next)
        return next
      })
    }, 30_000)
    return () => window.clearInterval(timer)
  }, [persistAndBroadcastLocal])

  const submitFoodRequest = useCallback(
    async (input: NewFoodRequestInput) => {
      applyLocalTransition(prev => applySubmitFoodRequest(prev, input))
      await syncWithApi('/api/rescue/requests', {
        method: 'POST',
        body: JSON.stringify(input),
      })
    },
    [applyLocalTransition, syncWithApi],
  )

  const acceptFoodRequest = useCallback(
    async (requestId: string) => {
      applyLocalTransition(prev => applyUpdateRequestStatus(prev, requestId, 'Accepted'))
      await syncWithApi(`/api/rescue/requests/${encodeURIComponent(requestId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Accepted' }),
      })
    },
    [applyLocalTransition, syncWithApi],
  )

  const declineFoodRequest = useCallback(
    async (requestId: string) => {
      applyLocalTransition(prev => applyUpdateRequestStatus(prev, requestId, 'Declined'))
      await syncWithApi(`/api/rescue/requests/${encodeURIComponent(requestId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Declined' }),
      })
    },
    [applyLocalTransition, syncWithApi],
  )

  const assignVolunteerToRequest = useCallback(
    async (requestId: string, volunteerId: string) => {
      applyLocalTransition(prev => applyAssignVolunteerToRequest(prev, requestId, volunteerId))
      await syncWithApi('/api/rescue/collections/assign', {
        method: 'POST',
        body: JSON.stringify({ requestId, volunteerId }),
      })
    },
    [applyLocalTransition, syncWithApi],
  )

  const updateCollectionStatus = useCallback(
    async (collectionId: string, status: CollectionStatus) => {
      applyLocalTransition(prev => applyUpdateCollectionStatus(prev, collectionId, status))
      await syncWithApi(`/api/rescue/collections/${encodeURIComponent(collectionId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
    },
    [applyLocalTransition, syncWithApi],
  )

  const allocateDistribution = useCallback(
    async (input: AllocateDistributionInput) => {
      applyLocalTransition(prev => applyAllocateDistribution(prev, input))
      await syncWithApi('/api/rescue/distributions', {
        method: 'POST',
        body: JSON.stringify(input),
      })
    },
    [applyLocalTransition, syncWithApi],
  )

  const assignDistributionVolunteer = useCallback(
    async (distributionId: string, volunteerId: string) => {
      applyLocalTransition(prev => applyAssignDistributionVolunteer(prev, distributionId, volunteerId))
      await syncWithApi(`/api/rescue/distributions/${encodeURIComponent(distributionId)}/assign`, {
        method: 'POST',
        body: JSON.stringify({ volunteerId }),
      })
    },
    [applyLocalTransition, syncWithApi],
  )

  const updateDistributionStatus = useCallback(
    async (distributionId: string, status: DistributionStatus, beneficiariesServed?: number) => {
      applyLocalTransition(prev => applyUpdateDistributionStatus(prev, distributionId, status, beneficiariesServed))
      await syncWithApi(`/api/rescue/distributions/${encodeURIComponent(distributionId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, beneficiariesServed }),
      })
    },
    [applyLocalTransition, syncWithApi],
  )

  const markNotificationRead = useCallback(
    async (id?: string) => {
      applyLocalTransition(prev => ({
        ...prev,
        notifications: prev.notifications.map(n => (!id || n.id === id ? { ...n, read: true } : n)),
      }))
      await syncWithApi('/api/rescue/notifications/read', {
        method: 'POST',
        body: JSON.stringify({ id }),
      })
    },
    [applyLocalTransition, syncWithApi],
  )

  const submitNgoRequest = useCallback(
    async (input: { requestId: string; ngoName: string; requestedKg: number; beneficiaries: number }) => {
      applyLocalTransition(prev => applySubmitNgoRequest(prev, input))
      await syncWithApi('/api/rescue/ngo-requests', {
        method: 'POST',
        body: JSON.stringify(input),
      })
    },
    [applyLocalTransition, syncWithApi],
  )

  const respondNgoRequest = useCallback(
    async (ngoRequestId: string, decision: 'Approved' | 'Declined') => {
      applyLocalTransition(prev => applyRespondNgoRequest(prev, ngoRequestId, decision))
      await syncWithApi(`/api/rescue/ngo-requests/${encodeURIComponent(ngoRequestId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ decision }),
      })
    },
    [applyLocalTransition, syncWithApi],
  )

  const resetDemoData = useCallback(() => {
    const fresh = applyScanDeadlineAlerts(createInitialRescueState())
    setState(fresh)
    persistAndBroadcastLocal(fresh)
  }, [persistAndBroadcastLocal])

  const stats = useMemo<ControlCentreStats>(() => {
    const activeRequests = state.requests.filter(r => r.status !== 'Declined')
    const urgentRequests = activeRequests.filter(r => {
      if (r.status === 'Collection Completed' || r.status === 'Food Collected') return false
      const u = assessUrgency(r).level
      return u === 'Critical' || u === 'High'
    }).length

    const pendingRequests = state.requests.filter(r => r.status === 'Pending').length
    const acceptedRequests = state.requests.filter(
      r => r.status !== 'Pending' && r.status !== 'Declined',
    ).length
    const volunteersAssigned = state.volunteers.filter(v => v.status !== 'Available').length

    const foodCollectedKg = Number(
      state.inventory.reduce((sum, item) => sum + item.quantityCollectedKg, 0).toFixed(1),
    )
    const foodAwaitingDistributionKg = Number(
      state.inventory.reduce((sum, item) => sum + item.remainingQuantityKg, 0).toFixed(1),
    )
    const foodDistributedKg = Number(
      state.inventory.reduce((sum, item) => sum + item.distributedQuantityKg, 0).toFixed(1),
    )
    const totalBeneficiariesHelped = state.distributions
      .filter(d => d.distributionStatus === 'Distributed')
      .reduce((sum, d) => sum + d.beneficiariesServed, 0)

    return {
      totalIncomingRequests: state.requests.length,
      pendingRequests,
      urgentRequests,
      acceptedRequests,
      volunteersAssigned,
      foodCollectedKg,
      foodAwaitingDistributionKg,
      foodDistributedKg,
      totalBeneficiariesHelped,
    }
  }, [state])

  const realtimeMode = isSupabaseConfigured
    ? 'supabase+sse'
    : sseConnected
      ? 'sse+broadcast'
      : 'local-sync'

  const value = useMemo<RescueContextValue>(
    () => ({
      state,
      stats,
      realtimeMode,
      submitFoodRequest,
      acceptFoodRequest,
      declineFoodRequest,
      assignVolunteerToRequest,
      updateCollectionStatus,
      allocateDistribution,
      assignDistributionVolunteer,
      updateDistributionStatus,
      markNotificationRead,
      submitNgoRequest,
      respondNgoRequest,
      resetDemoData,
    }),
    [
      state,
      stats,
      realtimeMode,
      submitFoodRequest,
      acceptFoodRequest,
      declineFoodRequest,
      assignVolunteerToRequest,
      updateCollectionStatus,
      allocateDistribution,
      assignDistributionVolunteer,
      updateDistributionStatus,
      markNotificationRead,
      submitNgoRequest,
      respondNgoRequest,
      resetDemoData,
    ],
  )

  return <RescueContext.Provider value={value}>{children}</RescueContext.Provider>
}

export function useRescue() {
  const ctx = useContext(RescueContext)
  if (!ctx) throw new Error('useRescue must be used inside RescueProvider')
  return ctx
}
