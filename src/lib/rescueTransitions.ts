import { assessUrgency, estimateCollectionMinutes, haversineKm, normalizeQuantityToKg } from './rescueEngine'
import type {
  CollectionStatus,
  DistributionStatus,
  EstablishmentType,
  FoodRequest,
  NgoPartnerRequest,
  RequestStatus,
  RescueNotification,
  RescueState,
  Volunteer,
} from '../types'

export interface NewFoodRequestInput {
  establishmentName: string
  establishmentType?: EstablishmentType
  foodName: string
  foodCategory: string
  foodType: 'Vegetarian' | 'Non-Vegetarian' | 'Vegan'
  availableQuantity: number
  quantityUnit: 'kg' | 'servings' | 'packets'
  servings?: number
  pickupLocation: string
  city: string
  latitude: number
  longitude: number
  preparationTime?: string
  safeConsumptionDeadline: string
  storageConditions: string
  notes?: string
  imageUrl?: string
  donorContact?: string
}

export interface AllocateDistributionInput {
  inventoryItemId: string
  distributionCentreId: string
  volunteerId?: string
  quantityAllocatedKg: number
  beneficiariesServed: number
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function releaseVolunteer(volunteers: Volunteer[], volunteerId: string | undefined, completeStats?: { kg?: number }): Volunteer[] {
  if (!volunteerId) return volunteers
  return volunteers.map(v => {
    if (v.id !== volunteerId) return v
    const nextActive = Math.max(0, v.activeTaskCount - 1)
    return {
      ...v,
      activeTaskCount: nextActive,
      completedAssignments: completeStats ? v.completedAssignments + 1 : v.completedAssignments,
      totalKgRescued: completeStats?.kg ? Number((v.totalKgRescued + completeStats.kg).toFixed(2)) : v.totalKgRescued,
      status: nextActive === 0 ? 'Available' : 'Busy',
      currentTaskSummary: nextActive === 0 ? undefined : v.currentTaskSummary,
    }
  })
}

export function applySubmitFoodRequest(state: RescueState, input: NewFoodRequestInput): RescueState {
  const now = new Date().toISOString()
  const quantityKg = normalizeQuantityToKg(input.availableQuantity, input.quantityUnit)

  // Estimate collection minutes from nearest available volunteer to pickup point
  const availableVols = state.volunteers.filter(v => v.status === 'Available')
  const pool = availableVols.length > 0 ? availableVols : state.volunteers
  let estMins = 22
  if (pool.length > 0) {
    const minDist = Math.min(...pool.map(v => haversineKm(input.latitude, input.longitude, v.latitude, v.longitude)))
    estMins = estimateCollectionMinutes(minDist)
  }

  const requestId = makeId('req')
  const newRequest: FoodRequest = {
    id: requestId,
    establishmentName: input.establishmentName.trim() || 'Green Spoon Restaurant',
    establishmentType: input.establishmentType || 'Restaurant',
    foodName: input.foodName.trim(),
    foodCategory: input.foodCategory,
    foodType: input.foodType,
    availableQuantity: Number(input.availableQuantity),
    quantityUnit: input.quantityUnit,
    quantityKg,
    servings: input.servings && input.servings > 0 ? input.servings : Math.max(1, Math.round(quantityKg / 0.3)),
    pickupLocation: input.pickupLocation.trim(),
    city: input.city.trim(),
    latitude: input.latitude,
    longitude: input.longitude,
    requestTime: now,
    preparationTime: input.preparationTime || new Date(Date.now() - 45 * 60_000).toISOString(),
    safeConsumptionDeadline: input.safeConsumptionDeadline,
    storageConditions: input.storageConditions,
    estimatedCollectionMinutes: estMins,
    status: 'Pending',
    notes: input.notes?.trim() || undefined,
    imageUrl: input.imageUrl,
    donorContact: input.donorContact || '+91 98765 43210',
  }

  const urgency = assessUrgency(newRequest)
  const quantityLabel = `${newRequest.availableQuantity} ${newRequest.quantityUnit}${newRequest.quantityUnit !== 'kg' ? ` (${quantityKg} kg)` : ''}`

  const newCollection = {
    id: makeId('col'),
    requestId,
    foodName: newRequest.foodName,
    establishmentName: newRequest.establishmentName,
    donorLocation: `${newRequest.pickupLocation}, ${newRequest.city}`,
    latitude: newRequest.latitude,
    longitude: newRequest.longitude,
    quantityKg,
    quantityLabel,
    collectionStatus: 'Pending' as CollectionStatus,
    addedToInventory: false,
  }

  const notifications: RescueNotification[] = [
    {
      id: makeId('notif'),
      category: urgency.level === 'Critical' || urgency.level === 'High' ? 'urgent_collection' : 'incoming_request',
      title:
        urgency.level === 'Critical'
          ? `CRITICAL food request: ${newRequest.foodName}`
          : urgency.level === 'High'
            ? `High-priority food request: ${newRequest.foodName}`
            : `New food request from ${newRequest.establishmentName}`,
      message: `${quantityLabel} at ${newRequest.pickupLocation}, ${newRequest.city}. ${urgency.reasons[0]}.`,
      severity: urgency.level === 'Critical' ? 'critical' : urgency.level === 'High' ? 'warning' : 'info',
      read: false,
      createdAt: now,
      relatedTab: 'requests',
      relatedId: requestId,
    },
    ...state.notifications,
  ]

  return {
    ...state,
    requests: [newRequest, ...state.requests],
    collections: [newCollection, ...state.collections],
    notifications,
    lastUpdated: now,
  }
}

export function applyUpdateRequestStatus(
  state: RescueState,
  requestId: string,
  status: Extract<RequestStatus, 'Accepted' | 'Declined'>,
): RescueState {
  const now = new Date().toISOString()
  const target = state.requests.find(r => r.id === requestId)
  if (!target) return state

  let volunteers = state.volunteers
  if (status === 'Declined' && target.assignedVolunteerId) {
    volunteers = releaseVolunteer(volunteers, target.assignedVolunteerId)
  }

  const requests = state.requests.map(r => (r.id === requestId ? { ...r, status } : r))
  const collections =
    status === 'Declined'
      ? state.collections.filter(c => c.requestId !== requestId || c.addedToInventory)
      : state.collections

  const notification: RescueNotification = {
    id: makeId('notif'),
    category: 'incoming_request',
    title: status === 'Accepted' ? `Request accepted: ${target.foodName}` : `Request declined: ${target.foodName}`,
    message:
      status === 'Accepted'
        ? `${target.establishmentName} (${target.quantityKg} kg) approved and ready for volunteer dispatch.`
        : `${target.establishmentName} request was marked as declined.`,
    severity: status === 'Accepted' ? 'success' : 'info',
    read: false,
    createdAt: now,
    relatedTab: status === 'Accepted' ? 'collections' : 'requests',
    relatedId: requestId,
  }

  return {
    ...state,
    requests,
    volunteers,
    collections,
    notifications: [notification, ...state.notifications],
    lastUpdated: now,
  }
}

export function applyAssignVolunteerToRequest(
  state: RescueState,
  requestId: string,
  volunteerId: string,
): RescueState {
  const now = new Date().toISOString()
  const request = state.requests.find(r => r.id === requestId)
  const volunteer = state.volunteers.find(v => v.id === volunteerId)
  if (!request || !volunteer) return state

  const prevVolunteerId = request.assignedVolunteerId
  const isReassign = Boolean(prevVolunteerId && prevVolunteerId !== volunteerId)

  let volunteers = state.volunteers
  if (isReassign) {
    volunteers = releaseVolunteer(volunteers, prevVolunteerId)
  }

  if (prevVolunteerId !== volunteerId) {
    volunteers = volunteers.map(v => {
      if (v.id !== volunteerId) return v
      const nextActive = v.activeTaskCount + 1
      return {
        ...v,
        activeTaskCount: nextActive,
        status: nextActive > 1 ? 'Busy' : 'Assigned',
        currentTaskSummary: `Collect: ${request.foodName} (${request.establishmentName})`,
      }
    })
  }

  const nextReqStatus: RequestStatus =
    request.status === 'Pending' || request.status === 'Accepted' ? 'Assigned' : request.status

  const requests = state.requests.map(r =>
    r.id === requestId
      ? { ...r, assignedVolunteerId: volunteerId, assignedAt: r.assignedAt || now, status: nextReqStatus }
      : r,
  )

  const existingCollection = state.collections.find(c => c.requestId === requestId)
  const quantityLabel = `${request.availableQuantity} ${request.quantityUnit}${request.quantityUnit !== 'kg' ? ` (${request.quantityKg} kg)` : ''}`

  const collections = existingCollection
    ? state.collections.map(c =>
        c.requestId === requestId
          ? {
              ...c,
              assignedVolunteerId: volunteerId,
              assignedVolunteerName: volunteer.name,
              assignmentTime: c.assignmentTime || now,
              collectionStatus: c.collectionStatus === 'Pending' ? ('Assigned' as CollectionStatus) : c.collectionStatus,
            }
          : c,
      )
    : [
        {
          id: makeId('col'),
          requestId,
          foodName: request.foodName,
          establishmentName: request.establishmentName,
          donorLocation: `${request.pickupLocation}, ${request.city}`,
          latitude: request.latitude,
          longitude: request.longitude,
          quantityKg: request.quantityKg,
          quantityLabel,
          assignedVolunteerId: volunteerId,
          assignedVolunteerName: volunteer.name,
          assignmentTime: now,
          collectionStatus: 'Assigned' as CollectionStatus,
          addedToInventory: false,
        },
        ...state.collections,
      ]

  const notification: RescueNotification = {
    id: makeId('notif'),
    category: 'volunteer_assigned',
    title: isReassign
      ? `Volunteer reassigned: ${volunteer.name}`
      : `Volunteer assigned: ${volunteer.name}`,
    message: `Assigned to collect ${request.foodName} (${request.quantityKg} kg) from ${request.establishmentName}.`,
    severity: 'info',
    read: false,
    createdAt: now,
    relatedTab: 'collections',
    relatedId: requestId,
  }

  return {
    ...state,
    requests,
    volunteers,
    collections,
    notifications: [notification, ...state.notifications],
    lastUpdated: now,
  }
}

export function applyUpdateCollectionStatus(
  state: RescueState,
  collectionId: string,
  nextStatus: CollectionStatus,
): RescueState {
  const now = new Date().toISOString()
  const collection = state.collections.find(c => c.id === collectionId)
  if (!collection) return state

  const request = state.requests.find(r => r.id === collection.requestId)
  let volunteers = state.volunteers
  let inventory = state.inventory
  const newNotifications: RescueNotification[] = []

  const shouldAddToInventory =
    (nextStatus === 'Food Collected' || nextStatus === 'Collection Completed') && !collection.addedToInventory

  if (shouldAddToInventory) {
    const invId = makeId('inv')
    inventory = [
      {
        id: invId,
        requestId: collection.requestId,
        collectionId: collection.id,
        foodName: collection.foodName,
        foodCategory: request?.foodCategory || 'Cooked meals',
        establishmentName: collection.establishmentName,
        quantityCollectedKg: collection.quantityKg,
        quantityLabel: collection.quantityLabel,
        collectionTime: now,
        safeConsumptionDeadline: request?.safeConsumptionDeadline || new Date(Date.now() + 4 * 3600_000).toISOString(),
        storageConditions: request?.storageConditions || 'Keep refrigerated',
        availableQuantityKg: collection.quantityKg,
        distributedQuantityKg: 0,
        remainingQuantityKg: collection.quantityKg,
      },
      ...inventory,
    ]

    newNotifications.push({
      id: makeId('notif'),
      category: 'pending_distribution',
      title: `Added to Central Inventory: ${collection.foodName}`,
      message: `${collection.quantityKg} kg collected from ${collection.establishmentName} and awaiting distribution.`,
      severity: 'success',
      read: false,
      createdAt: now,
      relatedTab: 'inventory',
      relatedId: invId,
    })
  }

  if (nextStatus === 'Volunteer On The Way' && collection.assignedVolunteerId) {
    volunteers = volunteers.map(v =>
      v.id === collection.assignedVolunteerId
        ? {
            ...v,
            status: 'Busy',
            currentTaskSummary: `En route to ${collection.establishmentName} (${collection.foodName})`,
          }
        : v,
    )
  }

  if (nextStatus === 'Food Collected' && collection.assignedVolunteerId) {
    volunteers = volunteers.map(v =>
      v.id === collection.assignedVolunteerId
        ? {
            ...v,
            status: 'Busy',
            currentTaskSummary: `Transporting ${collection.quantityKg} kg ${collection.foodName} to Central Hub`,
          }
        : v,
    )
  }

  if (nextStatus === 'Collection Completed') {
    if (collection.collectionStatus !== 'Collection Completed' && collection.assignedVolunteerId) {
      volunteers = releaseVolunteer(volunteers, collection.assignedVolunteerId, { kg: collection.quantityKg })
    }
    newNotifications.push({
      id: makeId('notif'),
      category: 'collection_completed',
      title: `Collection completed: ${collection.foodName}`,
      message: `${collection.assignedVolunteerName || 'Volunteer'} completed pickup of ${collection.quantityKg} kg from ${collection.establishmentName}.`,
      severity: 'success',
      read: false,
      createdAt: now,
      relatedTab: 'inventory',
      relatedId: collection.id,
    })
  }

  const collections = state.collections.map(c =>
    c.id === collectionId
      ? {
          ...c,
          collectionStatus: nextStatus,
          collectedAt:
            nextStatus === 'Food Collected' || nextStatus === 'Collection Completed'
              ? c.collectedAt || now
              : c.collectedAt,
          completedAt: nextStatus === 'Collection Completed' ? now : c.completedAt,
          addedToInventory: c.addedToInventory || shouldAddToInventory,
        }
      : c,
  )

  const requests = state.requests.map(r =>
    r.id === collection.requestId ? { ...r, status: nextStatus } : r,
  )

  return {
    ...state,
    requests,
    volunteers,
    collections,
    inventory,
    notifications: [...newNotifications, ...state.notifications],
    lastUpdated: now,
  }
}

export function applyAllocateDistribution(
  state: RescueState,
  input: AllocateDistributionInput,
): RescueState {
  const now = new Date().toISOString()
  const invItem = state.inventory.find(i => i.id === input.inventoryItemId)
  const centre = state.distributionCentres.find(c => c.id === input.distributionCentreId)
  if (!invItem || !centre || input.quantityAllocatedKg <= 0) return state

  const pendingAllocatedKg = state.distributions
    .filter(d => d.inventoryItemId === invItem.id && d.distributionStatus !== 'Distributed')
    .reduce((sum, d) => sum + d.quantityAllocatedKg, 0)
  const unallocated = Math.max(0, Number((invItem.remainingQuantityKg - pendingAllocatedKg).toFixed(2)))
  const allocatedQty = Number(Math.min(input.quantityAllocatedKg, unallocated).toFixed(2))
  if (allocatedQty <= 0) return state

  const volunteer = input.volunteerId ? state.volunteers.find(v => v.id === input.volunteerId) : undefined
  let volunteers = state.volunteers
  if (volunteer) {
    volunteers = volunteers.map(v => {
      if (v.id !== volunteer.id) return v
      const nextActive = v.activeTaskCount + 1
      return {
        ...v,
        activeTaskCount: nextActive,
        status: nextActive > 1 ? 'Busy' : 'Assigned',
        currentTaskSummary: `Deliver ${allocatedQty} kg ${invItem.foodName} to ${centre.name}`,
      }
    })
  }

  const distId = makeId('dist')
  const newDist = {
    id: distId,
    inventoryItemId: invItem.id,
    foodName: invItem.foodName,
    distributionCentreId: centre.id,
    distributionLocation: centre.name,
    latitude: centre.latitude,
    longitude: centre.longitude,
    assignedVolunteerId: volunteer?.id,
    assignedVolunteerName: volunteer?.name,
    quantityAllocatedKg: allocatedQty,
    distributionStatus: (volunteer ? 'Volunteer Assigned' : 'Awaiting Distribution') as DistributionStatus,
    beneficiariesServed: Math.max(1, Math.round(input.beneficiariesServed || allocatedQty / 0.3)),
    allocatedAt: now,
  }

  const notification: RescueNotification = {
    id: makeId('notif'),
    category: volunteer ? 'volunteer_assigned' : 'pending_distribution',
    title: volunteer
      ? `Distribution volunteer assigned: ${volunteer.name}`
      : `Distribution allocated to ${centre.name}`,
    message: `${allocatedQty} kg of ${invItem.foodName} allocated for ~${newDist.beneficiariesServed} beneficiaries at ${centre.name}.`,
    severity: 'info',
    read: false,
    createdAt: now,
    relatedTab: 'distribution',
    relatedId: distId,
  }

  return {
    ...state,
    volunteers,
    distributions: [newDist, ...state.distributions],
    notifications: [notification, ...state.notifications],
    lastUpdated: now,
  }
}

export function applyAssignDistributionVolunteer(
  state: RescueState,
  distributionId: string,
  volunteerId: string,
): RescueState {
  const now = new Date().toISOString()
  const dist = state.distributions.find(d => d.id === distributionId)
  const volunteer = state.volunteers.find(v => v.id === volunteerId)
  if (!dist || !volunteer) return state

  let volunteers = state.volunteers
  if (dist.assignedVolunteerId && dist.assignedVolunteerId !== volunteerId) {
    volunteers = releaseVolunteer(volunteers, dist.assignedVolunteerId)
  }

  if (dist.assignedVolunteerId !== volunteerId) {
    volunteers = volunteers.map(v => {
      if (v.id !== volunteerId) return v
      const nextActive = v.activeTaskCount + 1
      return {
        ...v,
        activeTaskCount: nextActive,
        status: nextActive > 1 ? 'Busy' : 'Assigned',
        currentTaskSummary: `Deliver ${dist.quantityAllocatedKg} kg ${dist.foodName} to ${dist.distributionLocation}`,
      }
    })
  }

  const distributions = state.distributions.map(d =>
    d.id === distributionId
      ? {
          ...d,
          assignedVolunteerId: volunteer.id,
          assignedVolunteerName: volunteer.name,
          distributionStatus:
            d.distributionStatus === 'Awaiting Distribution' ? ('Volunteer Assigned' as DistributionStatus) : d.distributionStatus,
        }
      : d,
  )

  const notification: RescueNotification = {
    id: makeId('notif'),
    category: 'volunteer_assigned',
    title: `Distribution volunteer assigned: ${volunteer.name}`,
    message: `Delivering ${dist.quantityAllocatedKg} kg ${dist.foodName} to ${dist.distributionLocation}.`,
    severity: 'info',
    read: false,
    createdAt: now,
    relatedTab: 'distribution',
    relatedId: distributionId,
  }

  return {
    ...state,
    volunteers,
    distributions,
    notifications: [notification, ...state.notifications],
    lastUpdated: now,
  }
}

export function applyUpdateDistributionStatus(
  state: RescueState,
  distributionId: string,
  nextStatus: DistributionStatus,
  beneficiariesOverride?: number,
): RescueState {
  const now = new Date().toISOString()
  const dist = state.distributions.find(d => d.id === distributionId)
  if (!dist) return state

  let volunteers = state.volunteers
  let inventory = state.inventory
  const newNotifications: RescueNotification[] = []

  if (nextStatus === 'In Transit' && dist.assignedVolunteerId) {
    volunteers = volunteers.map(v =>
      v.id === dist.assignedVolunteerId
        ? { ...v, status: 'Busy', currentTaskSummary: `In transit to ${dist.distributionLocation} (${dist.quantityAllocatedKg} kg)` }
        : v,
    )
  }

  const finalBeneficiaries =
    beneficiariesOverride && beneficiariesOverride > 0 ? beneficiariesOverride : dist.beneficiariesServed

  if (nextStatus === 'Distributed' && dist.distributionStatus !== 'Distributed') {
    inventory = inventory.map(item => {
      if (item.id !== dist.inventoryItemId) return item
      const distributedQuantityKg = Number(
        Math.min(item.availableQuantityKg, item.distributedQuantityKg + dist.quantityAllocatedKg).toFixed(2),
      )
      const remainingQuantityKg = Number(Math.max(0, item.availableQuantityKg - distributedQuantityKg).toFixed(2))
      return { ...item, distributedQuantityKg, remainingQuantityKg }
    })

    if (dist.assignedVolunteerId) {
      volunteers = releaseVolunteer(volunteers, dist.assignedVolunteerId, { kg: dist.quantityAllocatedKg })
    }

    newNotifications.push({
      id: makeId('notif'),
      category: 'collection_completed',
      title: `Food distributed: ${dist.foodName}`,
      message: `${dist.quantityAllocatedKg} kg delivered to ${dist.distributionLocation} serving ${finalBeneficiaries} beneficiaries.`,
      severity: 'success',
      read: false,
      createdAt: now,
      relatedTab: 'distribution',
      relatedId: distributionId,
    })
  }

  const distributions = state.distributions.map(d =>
    d.id === distributionId
      ? {
          ...d,
          distributionStatus: nextStatus,
          beneficiariesServed: finalBeneficiaries,
          distributedAt: nextStatus === 'Distributed' ? now : d.distributedAt,
        }
      : d,
  )

  return {
    ...state,
    volunteers,
    inventory,
    distributions,
    notifications: [...newNotifications, ...state.notifications],
    lastUpdated: now,
  }
}

export function applySubmitNgoRequest(
  state: RescueState,
  input: { requestId: string; ngoName: string; requestedKg: number; beneficiaries: number },
): RescueState {
  const now = new Date().toISOString()
  const req = state.requests.find(r => r.id === input.requestId)
  if (!req) return state

  const newNgoReq: NgoPartnerRequest = {
    id: makeId('ngo-req'),
    requestId: input.requestId,
    ngoName: input.ngoName,
    requestedKg: input.requestedKg,
    beneficiaries: input.beneficiaries,
    distanceKm: '2.6 km',
    status: 'Pending',
    createdAt: now,
  }

  const notification: RescueNotification = {
    id: makeId('notif'),
    category: 'incoming_request',
    title: `NGO partner request: ${input.ngoName}`,
    message: `Requested ${input.requestedKg} kg of ${req.foodName} for ${input.beneficiaries} beneficiaries.`,
    severity: 'info',
    read: false,
    createdAt: now,
    relatedTab: 'requests',
    relatedId: req.id,
  }

  return {
    ...state,
    ngoRequests: [newNgoReq, ...state.ngoRequests],
    notifications: [notification, ...state.notifications],
    lastUpdated: now,
  }
}

export function applyRespondNgoRequest(
  state: RescueState,
  ngoRequestId: string,
  decision: 'Approved' | 'Declined',
): RescueState {
  const now = new Date().toISOString()
  const target = state.ngoRequests.find(n => n.id === ngoRequestId)
  if (!target) return state

  const ngoRequests = state.ngoRequests.map(n => (n.id === ngoRequestId ? { ...n, status: decision } : n))
  const requests =
    decision === 'Approved'
      ? state.requests.map(r => (r.id === target.requestId && r.status === 'Pending' ? { ...r, status: 'Accepted' as RequestStatus } : r))
      : state.requests

  return {
    ...state,
    ngoRequests,
    requests,
    lastUpdated: now,
  }
}

export function applyScanDeadlineAlerts(state: RescueState, nowMs = Date.now()): RescueState {
  const thresholdMs = 120 * 60_000
  const additions: RescueNotification[] = []

  for (const item of state.inventory) {
    if (item.remainingQuantityKg <= 0) continue
    const msLeft = new Date(item.safeConsumptionDeadline).getTime() - nowMs
    if (msLeft > 0 && msLeft <= thresholdMs) {
      const alreadyExists = state.notifications.some(
        n => n.category === 'deadline_warning' && n.relatedId === item.id,
      )
      if (!alreadyExists) {
        additions.push({
          id: makeId('notif'),
          category: 'deadline_warning',
          title: `Safe-use deadline approaching: ${item.foodName}`,
          message: `${item.remainingQuantityKg} kg remaining in inventory expires in ${Math.max(1, Math.round(msLeft / 60_000))} mins.`,
          severity: 'warning',
          read: false,
          createdAt: new Date(nowMs).toISOString(),
          relatedTab: 'inventory',
          relatedId: item.id,
        })
      }
    }
  }

  if (additions.length === 0) return state
  return {
    ...state,
    notifications: [...additions, ...state.notifications],
    lastUpdated: new Date(nowMs).toISOString(),
  }
}
