export type Role = 'donor' | 'ngo' | 'volunteer' | 'admin'

export interface ToastMessage {
  id: number
  text: string
  type: 'success' | 'error'
}

export type UrgencyLevel = 'Critical' | 'High' | 'Normal'

export type EstablishmentType =
  | 'Restaurant'
  | 'Hotel'
  | 'Bakery'
  | 'Marriage Hall'
  | 'Supermarket'
  | 'Catering / Event'

export type RequestStatus =
  | 'Pending'
  | 'Accepted'
  | 'Assigned'
  | 'Volunteer On The Way'
  | 'Food Collected'
  | 'Collection Completed'
  | 'Declined'

export type CollectionStatus =
  | 'Pending'
  | 'Assigned'
  | 'Volunteer On The Way'
  | 'Food Collected'
  | 'Collection Completed'

export type VolunteerStatus = 'Available' | 'Assigned' | 'Busy'

export type DistributionStatus =
  | 'Awaiting Distribution'
  | 'Volunteer Assigned'
  | 'In Transit'
  | 'Distributed'

export type NotificationCategory =
  | 'incoming_request'
  | 'urgent_collection'
  | 'volunteer_assigned'
  | 'collection_completed'
  | 'deadline_warning'
  | 'pending_distribution'

export interface FoodRequest {
  id: string
  establishmentName: string
  establishmentType: EstablishmentType
  foodName: string
  foodCategory: string
  foodType: 'Vegetarian' | 'Non-Vegetarian' | 'Vegan'
  availableQuantity: number
  quantityUnit: 'kg' | 'servings' | 'packets'
  quantityKg: number
  servings: number
  pickupLocation: string
  city: string
  latitude: number
  longitude: number
  requestTime: string
  preparationTime: string
  safeConsumptionDeadline: string
  storageConditions: string
  estimatedCollectionMinutes: number
  status: RequestStatus
  assignedVolunteerId?: string
  assignedAt?: string
  notes?: string
  imageUrl?: string
  donorContact?: string
}

export interface Volunteer {
  id: string
  name: string
  phone: string
  email: string
  city: string
  vehicle: string
  capacityKg: number
  latitude: number
  longitude: number
  status: VolunteerStatus
  activeTaskCount: number
  completedAssignments: number
  totalKgRescued: number
  rating: number
  currentTaskSummary?: string
}

export interface CollectionRecord {
  id: string
  requestId: string
  foodName: string
  establishmentName: string
  donorLocation: string
  latitude: number
  longitude: number
  quantityKg: number
  quantityLabel: string
  assignedVolunteerId?: string
  assignedVolunteerName?: string
  assignmentTime?: string
  collectionStatus: CollectionStatus
  collectedAt?: string
  completedAt?: string
  addedToInventory: boolean
}

export interface InventoryItem {
  id: string
  requestId: string
  collectionId: string
  foodName: string
  foodCategory: string
  establishmentName: string
  quantityCollectedKg: number
  quantityLabel: string
  collectionTime: string
  safeConsumptionDeadline: string
  storageConditions: string
  availableQuantityKg: number
  distributedQuantityKg: number
  remainingQuantityKg: number
}

export interface DistributionCentre {
  id: string
  name: string
  type: string
  address: string
  city: string
  latitude: number
  longitude: number
  contactPhone: string
  dailyCapacityBeneficiaries: number
}

export interface DistributionRecord {
  id: string
  inventoryItemId: string
  foodName: string
  distributionCentreId: string
  distributionLocation: string
  latitude: number
  longitude: number
  assignedVolunteerId?: string
  assignedVolunteerName?: string
  quantityAllocatedKg: number
  distributionStatus: DistributionStatus
  beneficiariesServed: number
  allocatedAt: string
  distributedAt?: string
}

export interface RescueNotification {
  id: string
  category: NotificationCategory
  title: string
  message: string
  severity: 'critical' | 'warning' | 'info' | 'success'
  read: boolean
  createdAt: string
  relatedTab?: string
  relatedId?: string
}

export interface NgoPartnerRequest {
  id: string
  requestId: string
  ngoName: string
  requestedKg: number
  beneficiaries: number
  distanceKm: string
  status: 'Pending' | 'Approved' | 'Declined'
  createdAt: string
}

export interface RescueState {
  requests: FoodRequest[]
  volunteers: Volunteer[]
  collections: CollectionRecord[]
  inventory: InventoryItem[]
  distributionCentres: DistributionCentre[]
  distributions: DistributionRecord[]
  notifications: RescueNotification[]
  ngoRequests: NgoPartnerRequest[]
  lastUpdated: string
}

export interface UrgencyAssessment {
  level: UrgencyLevel
  score: number
  minutesRemaining: number
  effectiveBufferMinutes: number
  foodAgeMinutes: number
  reasons: string[]
}
