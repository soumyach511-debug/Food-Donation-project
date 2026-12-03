import express, { Response } from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

dotenv.config()

const app = express()
app.use(cors())
app.use(express.json())

const minsFromNow = (offsetMinutes: number) =>
  new Date(Date.now() + offsetMinutes * 60_000).toISOString()

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function normalizeKg(quantity: number, unit: string) {
  const safe = Math.max(0, Number(quantity) || 0)
  if (unit === 'kg') return Number(safe.toFixed(2))
  if (unit === 'servings') return Number((safe * 0.35).toFixed(2))
  return Number((safe * 0.45).toFixed(2))
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2))
}

function buildInitialState() {
  return {
    requests: [
      {
        id: 'req-101',
        establishmentName: 'Shubham Grand Marriage Hall',
        establishmentType: 'Marriage Hall',
        foodName: 'South Indian Festive Meals & Pulao',
        foodCategory: 'Cooked meals',
        foodType: 'Vegetarian',
        availableQuantity: 48,
        quantityUnit: 'kg',
        quantityKg: 48,
        servings: 160,
        pickupLocation: '19, Palace Cross Road, Malleshwaram',
        city: 'Bengaluru',
        latitude: 13.0031,
        longitude: 77.5729,
        requestTime: minsFromNow(-18),
        preparationTime: minsFromNow(-165),
        safeConsumptionDeadline: minsFromNow(105),
        storageConditions: 'Room temperature',
        estimatedCollectionMinutes: 25,
        status: 'Pending',
        notes: 'Packed in insulated steel vessels; bring 4 food-grade crates.',
        imageUrl: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85',
        donorContact: '+91 98450 22190',
      },
      {
        id: 'req-102',
        establishmentName: 'Green Spoon Restaurant',
        establishmentType: 'Restaurant',
        foodName: 'Fresh Vegetarian Meals',
        foodCategory: 'Cooked meals',
        foodType: 'Vegetarian',
        availableQuantity: 24,
        quantityUnit: 'kg',
        quantityKg: 24,
        servings: 80,
        pickupLocation: '12, 1st Cross, Indiranagar',
        city: 'Bengaluru',
        latitude: 12.9784,
        longitude: 77.6408,
        requestTime: minsFromNow(-42),
        preparationTime: minsFromNow(-140),
        safeConsumptionDeadline: minsFromNow(210),
        storageConditions: 'Keep refrigerated',
        estimatedCollectionMinutes: 18,
        status: 'Assigned',
        assignedVolunteerId: 'vol-2',
        assignedAt: minsFromNow(-24),
        notes: 'Individually packed lunch portions ready at side counter.',
        imageUrl: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85',
        donorContact: '+91 98765 43210',
      },
      {
        id: 'req-103',
        establishmentName: 'Royal Orchid Gardenia Hotel',
        establishmentType: 'Hotel',
        foodName: 'Buffet Rice, Dal Tadka & Paneer Curry',
        foodCategory: 'Cooked meals',
        foodType: 'Vegetarian',
        availableQuantity: 32,
        quantityUnit: 'kg',
        quantityKg: 32,
        servings: 105,
        pickupLocation: '1, Residency Road, Ashok Nagar',
        city: 'Bengaluru',
        latitude: 12.9718,
        longitude: 77.5994,
        requestTime: minsFromNow(-12),
        preparationTime: minsFromNow(-195),
        safeConsumptionDeadline: minsFromNow(140),
        storageConditions: 'Hot food warmer',
        estimatedCollectionMinutes: 22,
        status: 'Accepted',
        notes: 'Banquet excess untouched in chafing dishes; hotel kitchen staff assisting.',
        imageUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=85',
        donorContact: '+91 98451 88123',
      },
      {
        id: 'req-104',
        establishmentName: 'The Daily Crumb Bakery',
        establishmentType: 'Bakery',
        foodName: 'Artisan Bread & Pastries',
        foodCategory: 'Bakery',
        foodType: 'Vegetarian',
        availableQuantity: 35,
        quantityUnit: 'packets',
        quantityKg: 15.75,
        servings: 105,
        pickupLocation: '44, 100 Feet Road, Indiranagar',
        city: 'Bengaluru',
        latitude: 12.9719,
        longitude: 77.6412,
        requestTime: minsFromNow(-65),
        preparationTime: minsFromNow(-260),
        safeConsumptionDeadline: minsFromNow(620),
        storageConditions: 'Room temperature',
        estimatedCollectionMinutes: 20,
        status: 'Volunteer On The Way',
        assignedVolunteerId: 'vol-3',
        assignedAt: minsFromNow(-30),
        notes: 'Same-day multigrain loaves, buns, and fruit tarts.',
        imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=85',
        donorContact: '+91 99001 44512',
      },
      {
        id: 'req-105',
        establishmentName: 'FreshMart Superstore',
        establishmentType: 'Supermarket',
        foodName: 'Fresh Fruit Assortment',
        foodCategory: 'Fruits',
        foodType: 'Vegan',
        availableQuantity: 18,
        quantityUnit: 'kg',
        quantityKg: 18,
        servings: 60,
        pickupLocation: '88, CMH Road, Indiranagar',
        city: 'Bengaluru',
        latitude: 12.9781,
        longitude: 77.6387,
        requestTime: minsFromNow(-35),
        preparationTime: minsFromNow(-90),
        safeConsumptionDeadline: minsFromNow(900),
        storageConditions: 'Keep refrigerated',
        estimatedCollectionMinutes: 24,
        status: 'Pending',
        notes: 'Sorted bananas, apples, and guavas in clean crates.',
        imageUrl: 'https://images.unsplash.com/photo-1619566636858-adf3ef4640b1?auto=format&fit=crop&w=900&q=85',
        donorContact: '+91 97412 30819',
      },
      {
        id: 'req-106',
        establishmentName: 'Namma Organic Supermarket',
        establishmentType: 'Supermarket',
        foodName: 'Vegetable Grocery Boxes',
        foodCategory: 'Groceries',
        foodType: 'Vegan',
        availableQuantity: 42,
        quantityUnit: 'kg',
        quantityKg: 42,
        servings: 140,
        pickupLocation: '21, 12th Main Road, HAL 2nd Stage',
        city: 'Bengaluru',
        latitude: 12.9698,
        longitude: 77.6474,
        requestTime: minsFromNow(-210),
        preparationTime: minsFromNow(-300),
        safeConsumptionDeadline: minsFromNow(1440),
        storageConditions: 'Room temperature',
        estimatedCollectionMinutes: 26,
        status: 'Collection Completed',
        assignedVolunteerId: 'vol-1',
        assignedAt: minsFromNow(-180),
        notes: 'Collected in reusable plastic crates and logged in central store.',
        imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=85',
        donorContact: '+91 98802 11904',
      },
    ],
    volunteers: [
      {
        id: 'vol-1',
        name: 'Arjun Kumar',
        phone: '+91 98765 43212',
        email: 'arjun.kumar@foodbridge.org',
        city: 'Bengaluru',
        vehicle: 'Refrigerated Van',
        capacityKg: 120,
        latitude: 12.9766,
        longitude: 77.6321,
        status: 'Available',
        activeTaskCount: 0,
        completedAssignments: 32,
        totalKgRescued: 540,
        rating: 4.9,
      },
      {
        id: 'vol-2',
        name: 'Meera Nair',
        phone: '+91 98455 77102',
        email: 'meera.nair@foodbridge.org',
        city: 'Bengaluru',
        vehicle: 'Cargo E-Bike',
        capacityKg: 45,
        latitude: 12.9822,
        longitude: 77.6285,
        status: 'Assigned',
        activeTaskCount: 1,
        completedAssignments: 27,
        totalKgRescued: 392,
        rating: 4.9,
        currentTaskSummary: 'Pickup: Fresh Vegetarian Meals (Green Spoon Restaurant)',
      },
      {
        id: 'vol-3',
        name: 'Rohan Deshmukh',
        phone: '+91 99801 66432',
        email: 'rohan.d@foodbridge.org',
        city: 'Bengaluru',
        vehicle: 'Hatchback',
        capacityKg: 80,
        latitude: 12.9685,
        longitude: 77.6365,
        status: 'Busy',
        activeTaskCount: 1,
        completedAssignments: 41,
        totalKgRescued: 718,
        rating: 5.0,
        currentTaskSummary: 'En route: Artisan Bread & Pastries (The Daily Crumb)',
      },
      {
        id: 'vol-4',
        name: 'Priya Sharma',
        phone: '+91 97390 12045',
        email: 'priya.sharma@foodbridge.org',
        city: 'Bengaluru',
        vehicle: 'Two-Wheeler',
        capacityKg: 35,
        latitude: 12.9942,
        longitude: 77.5811,
        status: 'Available',
        activeTaskCount: 0,
        completedAssignments: 19,
        totalKgRescued: 265,
        rating: 4.8,
      },
      {
        id: 'vol-5',
        name: 'Karthik Gowda',
        phone: '+91 96112 88940',
        email: 'karthik.g@foodbridge.org',
        city: 'Bengaluru',
        vehicle: 'Refrigerated Van',
        capacityKg: 150,
        latitude: 12.9628,
        longitude: 77.5956,
        status: 'Busy',
        activeTaskCount: 1,
        completedAssignments: 36,
        totalKgRescued: 842,
        rating: 4.9,
        currentTaskSummary: 'Delivering 28 kg Cooked Meals to Hope Foundation Shelter',
      },
      {
        id: 'vol-6',
        name: 'Ananya Iyer',
        phone: '+91 98459 55110',
        email: 'ananya.i@foodbridge.org',
        city: 'Bengaluru',
        vehicle: 'Hatchback',
        capacityKg: 70,
        latitude: 12.9712,
        longitude: 77.6115,
        status: 'Available',
        activeTaskCount: 0,
        completedAssignments: 24,
        totalKgRescued: 318,
        rating: 4.8,
      },
    ],
    collections: [
      {
        id: 'col-101',
        requestId: 'req-101',
        foodName: 'South Indian Festive Meals & Pulao',
        establishmentName: 'Shubham Grand Marriage Hall',
        donorLocation: '19, Palace Cross Road, Malleshwaram, Bengaluru',
        latitude: 13.0031,
        longitude: 77.5729,
        quantityKg: 48,
        quantityLabel: '48 kg',
        collectionStatus: 'Pending',
        addedToInventory: false,
      },
      {
        id: 'col-102',
        requestId: 'req-102',
        foodName: 'Fresh Vegetarian Meals',
        establishmentName: 'Green Spoon Restaurant',
        donorLocation: '12, 1st Cross, Indiranagar, Bengaluru',
        latitude: 12.9784,
        longitude: 77.6408,
        quantityKg: 24,
        quantityLabel: '24 kg',
        assignedVolunteerId: 'vol-2',
        assignedVolunteerName: 'Meera Nair',
        assignmentTime: minsFromNow(-24),
        collectionStatus: 'Assigned',
        addedToInventory: false,
      },
      {
        id: 'col-104',
        requestId: 'req-104',
        foodName: 'Artisan Bread & Pastries',
        establishmentName: 'The Daily Crumb Bakery',
        donorLocation: '44, 100 Feet Road, Indiranagar, Bengaluru',
        latitude: 12.9719,
        longitude: 77.6412,
        quantityKg: 15.75,
        quantityLabel: '35 packets (15.8 kg)',
        assignedVolunteerId: 'vol-3',
        assignedVolunteerName: 'Rohan Deshmukh',
        assignmentTime: minsFromNow(-30),
        collectionStatus: 'Volunteer On The Way',
        addedToInventory: false,
      },
      {
        id: 'col-106',
        requestId: 'req-106',
        foodName: 'Vegetable Grocery Boxes',
        establishmentName: 'Namma Organic Supermarket',
        donorLocation: '21, 12th Main Road, HAL 2nd Stage, Bengaluru',
        latitude: 12.9698,
        longitude: 77.6474,
        quantityKg: 42,
        quantityLabel: '42 kg',
        assignedVolunteerId: 'vol-1',
        assignedVolunteerName: 'Arjun Kumar',
        assignmentTime: minsFromNow(-180),
        collectionStatus: 'Collection Completed',
        collectedAt: minsFromNow(-130),
        completedAt: minsFromNow(-105),
        addedToInventory: true,
      },
    ],
    inventory: [
      {
        id: 'inv-106',
        requestId: 'req-106',
        collectionId: 'col-106',
        foodName: 'Vegetable Grocery Boxes',
        foodCategory: 'Groceries',
        establishmentName: 'Namma Organic Supermarket',
        quantityCollectedKg: 42,
        quantityLabel: '42 kg',
        collectionTime: minsFromNow(-130),
        safeConsumptionDeadline: minsFromNow(1440),
        storageConditions: 'Room temperature',
        availableQuantityKg: 42,
        distributedQuantityKg: 18,
        remainingQuantityKg: 24,
      },
      {
        id: 'inv-100',
        requestId: 'req-100',
        collectionId: 'col-100',
        foodName: 'Midday Hot Khichdi & Sabzi Packs',
        foodCategory: 'Cooked meals',
        establishmentName: 'Sattvam Hospitality Hotel',
        quantityCollectedKg: 28,
        quantityLabel: '28 kg',
        collectionTime: minsFromNow(-95),
        safeConsumptionDeadline: minsFromNow(115),
        storageConditions: 'Keep refrigerated',
        availableQuantityKg: 28,
        distributedQuantityKg: 0,
        remainingQuantityKg: 28,
      },
    ],
    distributionCentres: [
      {
        id: 'dc-1',
        name: 'Hope Foundation Community Kitchen',
        type: 'Community Kitchen',
        address: '14, Mission Road, Sampangi Rama Nagar',
        city: 'Bengaluru',
        latitude: 12.9661,
        longitude: 77.5902,
        contactPhone: '+91 98765 43211',
        dailyCapacityBeneficiaries: 350,
      },
      {
        id: 'dc-2',
        name: 'Ashraya Elderly & Shelter Home',
        type: 'Old Age Home',
        address: '72, 8th Main, Rajajinagar',
        city: 'Bengaluru',
        latitude: 12.9912,
        longitude: 77.5548,
        contactPhone: '+91 98452 33910',
        dailyCapacityBeneficiaries: 210,
      },
      {
        id: 'dc-3',
        name: 'Seva Deepa Youth Care Hub',
        type: 'NGO Hub',
        address: '5, Ulsoor Lake Road, Halasuru',
        city: 'Bengaluru',
        latitude: 12.9817,
        longitude: 77.6214,
        contactPhone: '+91 97400 71234',
        dailyCapacityBeneficiaries: 280,
      },
      {
        id: 'dc-4',
        name: 'Koramangala Night Shelter Centre',
        type: 'Shelter Home',
        address: '108, 4th Block, Koramangala',
        city: 'Bengaluru',
        latitude: 12.9352,
        longitude: 77.6245,
        contactPhone: '+91 99160 44120',
        dailyCapacityBeneficiaries: 240,
      },
    ],
    distributions: [
      {
        id: 'dist-201',
        inventoryItemId: 'inv-106',
        foodName: 'Vegetable Grocery Boxes',
        distributionCentreId: 'dc-1',
        distributionLocation: 'Hope Foundation Community Kitchen',
        latitude: 12.9661,
        longitude: 77.5902,
        assignedVolunteerId: 'vol-1',
        assignedVolunteerName: 'Arjun Kumar',
        quantityAllocatedKg: 18,
        distributionStatus: 'Distributed',
        beneficiariesServed: 62,
        allocatedAt: minsFromNow(-90),
        distributedAt: minsFromNow(-45),
      },
      {
        id: 'dist-202',
        inventoryItemId: 'inv-100',
        foodName: 'Midday Hot Khichdi & Sabzi Packs',
        distributionCentreId: 'dc-1',
        distributionLocation: 'Hope Foundation Community Kitchen',
        latitude: 12.9661,
        longitude: 77.5902,
        assignedVolunteerId: 'vol-5',
        assignedVolunteerName: 'Karthik Gowda',
        quantityAllocatedKg: 28,
        distributionStatus: 'In Transit',
        beneficiariesServed: 95,
        allocatedAt: minsFromNow(-30),
      },
    ],
    notifications: [
      {
        id: 'notif-1',
        category: 'urgent_collection',
        title: 'Critical urgency: Marriage hall surplus expires in <2h',
        message: 'Shubham Grand Marriage Hall posted 48 kg South Indian Festive Meals (Room temp). Assign nearest volunteer immediately.',
        severity: 'critical',
        read: false,
        createdAt: minsFromNow(-18),
        relatedTab: 'requests',
        relatedId: 'req-101',
      },
      {
        id: 'notif-2',
        category: 'deadline_warning',
        title: 'Inventory approaching safe-use deadline',
        message: 'Midday Hot Khichdi & Sabzi Packs (28 kg) must be distributed within 2 hours.',
        severity: 'warning',
        read: false,
        createdAt: minsFromNow(-15),
        relatedTab: 'inventory',
        relatedId: 'inv-100',
      },
      {
        id: 'notif-3',
        category: 'volunteer_assigned',
        title: 'Volunteer assigned to Green Spoon Restaurant',
        message: 'Meera Nair assigned for 24 kg Fresh Vegetarian Meals collection.',
        severity: 'info',
        read: false,
        createdAt: minsFromNow(-24),
        relatedTab: 'collections',
        relatedId: 'col-102',
      },
      {
        id: 'notif-4',
        category: 'pending_distribution',
        title: '24 kg awaiting distribution in Central Inventory',
        message: 'Vegetable Grocery Boxes from Namma Organic Supermarket ready for dispatch.',
        severity: 'info',
        read: true,
        createdAt: minsFromNow(-40),
        relatedTab: 'distribution',
        relatedId: 'inv-106',
      },
    ],
    ngoRequests: [
      {
        id: 'ngo-req-1',
        requestId: 'req-102',
        ngoName: 'Hope Foundation',
        requestedKg: 15,
        beneficiaries: 65,
        distanceKm: '2.4 km',
        status: 'Pending',
        createdAt: minsFromNow(-20),
      },
      {
        id: 'ngo-req-2',
        requestId: 'req-105',
        ngoName: 'Community First NGO',
        requestedKg: 8,
        beneficiaries: 30,
        distanceKm: '3.1 km',
        status: 'Pending',
        createdAt: minsFromNow(-12),
      },
    ],
    lastUpdated: new Date().toISOString(),
  }
}

let rescueState = buildInitialState()
const sseClients = new Set<Response>()

function broadcastState() {
  rescueState.lastUpdated = new Date().toISOString()
  const payload = `data: ${JSON.stringify(rescueState)}\n\n`
  sseClients.forEach(client => {
    client.write(payload)
  })
}

function releaseVolunteer(volunteerId: string | undefined, completeStats?: { kg?: number }) {
  if (!volunteerId) return
  rescueState.volunteers = rescueState.volunteers.map(v => {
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

app.get('/api/health', (_req, res) => res.json({ status: 'ok', demo: true, realtime: 'sse' }))

app.get('/api/rescue/state', (_req, res) => {
  res.json(rescueState)
})

app.get('/api/rescue/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.flushHeaders()
  res.write(`data: ${JSON.stringify(rescueState)}\n\n`)
  sseClients.add(res)
  req.on('close', () => {
    sseClients.delete(res)
  })
})

app.post('/api/rescue/requests', (req, res) => {
  const input = req.body || {}
  if (!input.foodName || !input.availableQuantity || Number(input.availableQuantity) <= 0 || !input.pickupLocation) {
    return res.status(400).json({ message: 'Food name, positive quantity, and pickup location are required.' })
  }
  const now = new Date().toISOString()
  const unit = input.quantityUnit || 'kg'
  const quantityKg = normalizeKg(input.availableQuantity, unit)
  const lat = Number(input.latitude) || 12.9716
  const lng = Number(input.longitude) || 77.5946
  const pool = rescueState.volunteers.filter(v => v.status === 'Available')
  const candidates = pool.length > 0 ? pool : rescueState.volunteers
  const minDist = candidates.length > 0 ? Math.min(...candidates.map(v => haversineKm(lat, lng, v.latitude, v.longitude))) : 3
  const estMins = Math.max(12, Math.round(minDist * 4.5 + 10))
  const requestId = makeId('req')

  const newReq = {
    id: requestId,
    establishmentName: String(input.establishmentName || 'Green Spoon Restaurant').trim(),
    establishmentType: input.establishmentType || 'Restaurant',
    foodName: String(input.foodName).trim(),
    foodCategory: input.foodCategory || 'Cooked meals',
    foodType: input.foodType || 'Vegetarian',
    availableQuantity: Number(input.availableQuantity),
    quantityUnit: unit,
    quantityKg,
    servings: Number(input.servings) || Math.max(1, Math.round(quantityKg / 0.3)),
    pickupLocation: String(input.pickupLocation).trim(),
    city: String(input.city || 'Bengaluru').trim(),
    latitude: lat,
    longitude: lng,
    requestTime: now,
    preparationTime: input.preparationTime || new Date(Date.now() - 45 * 60_000).toISOString(),
    safeConsumptionDeadline: input.safeConsumptionDeadline || new Date(Date.now() + 4 * 3600_000).toISOString(),
    storageConditions: input.storageConditions || 'Room temperature',
    estimatedCollectionMinutes: estMins,
    status: 'Pending',
    notes: input.notes,
    imageUrl: input.imageUrl,
    donorContact: input.donorContact || '+91 98765 43210',
  }

  const quantityLabel = `${newReq.availableQuantity} ${newReq.quantityUnit}${newReq.quantityUnit !== 'kg' ? ` (${quantityKg} kg)` : ''}`
  const newCollection = {
    id: makeId('col'),
    requestId,
    foodName: newReq.foodName,
    establishmentName: newReq.establishmentName,
    donorLocation: `${newReq.pickupLocation}, ${newReq.city}`,
    latitude: lat,
    longitude: lng,
    quantityKg,
    quantityLabel,
    collectionStatus: 'Pending',
    addedToInventory: false,
  }

  const minsLeft = Math.round((new Date(newReq.safeConsumptionDeadline).getTime() - Date.now()) / 60_000)
  const isCritical = minsLeft <= 150
  rescueState.requests.unshift(newReq as never)
  rescueState.collections.unshift(newCollection as never)
  rescueState.notifications.unshift({
    id: makeId('notif'),
    category: isCritical ? 'urgent_collection' : 'incoming_request',
    title: isCritical ? `CRITICAL food request: ${newReq.foodName}` : `New food request from ${newReq.establishmentName}`,
    message: `${quantityLabel} at ${newReq.pickupLocation}, ${newReq.city}.`,
    severity: isCritical ? 'critical' : 'info',
    read: false,
    createdAt: now,
    relatedTab: 'requests',
    relatedId: requestId,
  } as never)

  broadcastState()
  return res.status(201).json(rescueState)
})

app.patch('/api/rescue/requests/:id/status', (req, res) => {
  const { id } = req.params
  const { status } = req.body || {}
  const target = rescueState.requests.find(r => r.id === id)
  if (!target) return res.status(404).json({ message: 'Request not found' })

  if (status === 'Declined' && target.assignedVolunteerId) {
    releaseVolunteer(target.assignedVolunteerId)
  }
  target.status = status
  if (status === 'Declined') {
    rescueState.collections = rescueState.collections.filter(c => c.requestId !== id || c.addedToInventory)
  }
  rescueState.notifications.unshift({
    id: makeId('notif'),
    category: 'incoming_request',
    title: status === 'Accepted' ? `Request accepted: ${target.foodName}` : `Request declined: ${target.foodName}`,
    message: `${target.establishmentName} (${target.quantityKg} kg) updated to ${status}.`,
    severity: status === 'Accepted' ? 'success' : 'info',
    read: false,
    createdAt: new Date().toISOString(),
    relatedTab: status === 'Accepted' ? 'collections' : 'requests',
    relatedId: id,
  } as never)
  broadcastState()
  return res.json(rescueState)
})

app.post('/api/rescue/collections/assign', (req, res) => {
  const { requestId, volunteerId } = req.body || {}
  const request = rescueState.requests.find(r => r.id === requestId)
  const volunteer = rescueState.volunteers.find(v => v.id === volunteerId)
  if (!request || !volunteer) return res.status(404).json({ message: 'Request or volunteer not found' })

  const now = new Date().toISOString()
  const prevId = request.assignedVolunteerId
  if (prevId && prevId !== volunteerId) {
    releaseVolunteer(prevId)
  }
  if (prevId !== volunteerId) {
    volunteer.activeTaskCount += 1
    volunteer.status = volunteer.activeTaskCount > 1 ? 'Busy' : 'Assigned'
    volunteer.currentTaskSummary = `Collect: ${request.foodName} (${request.establishmentName})`
  }
  request.assignedVolunteerId = volunteerId
  request.assignedAt = request.assignedAt || now
  if (request.status === 'Pending' || request.status === 'Accepted') {
    request.status = 'Assigned'
  }
  const existingCol = rescueState.collections.find(c => c.requestId === requestId)
  if (existingCol) {
    existingCol.assignedVolunteerId = volunteerId
    existingCol.assignedVolunteerName = volunteer.name
    existingCol.assignmentTime = existingCol.assignmentTime || now
    if (existingCol.collectionStatus === 'Pending') existingCol.collectionStatus = 'Assigned'
  }
  rescueState.notifications.unshift({
    id: makeId('notif'),
    category: 'volunteer_assigned',
    title: prevId && prevId !== volunteerId ? `Volunteer reassigned: ${volunteer.name}` : `Volunteer assigned: ${volunteer.name}`,
    message: `Assigned to collect ${request.foodName} (${request.quantityKg} kg) from ${request.establishmentName}.`,
    severity: 'info',
    read: false,
    createdAt: now,
    relatedTab: 'collections',
    relatedId: requestId,
  } as never)
  broadcastState()
  return res.json(rescueState)
})

app.patch('/api/rescue/collections/:id/status', (req, res) => {
  const { id } = req.params
  const { status } = req.body || {}
  const collection = rescueState.collections.find(c => c.id === id)
  if (!collection) return res.status(404).json({ message: 'Collection not found' })

  const now = new Date().toISOString()
  const request = rescueState.requests.find(r => r.id === collection.requestId)
  const shouldAddToInventory =
    (status === 'Food Collected' || status === 'Collection Completed') && !collection.addedToInventory

  if (shouldAddToInventory) {
    const invId = makeId('inv')
    rescueState.inventory.unshift({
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
    } as never)
    collection.addedToInventory = true
    rescueState.notifications.unshift({
      id: makeId('notif'),
      category: 'pending_distribution',
      title: `Added to Central Inventory: ${collection.foodName}`,
      message: `${collection.quantityKg} kg collected from ${collection.establishmentName} and awaiting distribution.`,
      severity: 'success',
      read: false,
      createdAt: now,
      relatedTab: 'inventory',
      relatedId: invId,
    } as never)
  }

  if (status === 'Collection Completed' && collection.collectionStatus !== 'Collection Completed') {
    releaseVolunteer(collection.assignedVolunteerId, { kg: collection.quantityKg })
    rescueState.notifications.unshift({
      id: makeId('notif'),
      category: 'collection_completed',
      title: `Collection completed: ${collection.foodName}`,
      message: `${collection.assignedVolunteerName || 'Volunteer'} completed pickup of ${collection.quantityKg} kg from ${collection.establishmentName}.`,
      severity: 'success',
      read: false,
      createdAt: now,
      relatedTab: 'inventory',
      relatedId: collection.id,
    } as never)
  } else if (status === 'Volunteer On The Way' && collection.assignedVolunteerId) {
    const vol = rescueState.volunteers.find(v => v.id === collection.assignedVolunteerId)
    if (vol) {
      vol.status = 'Busy'
      vol.currentTaskSummary = `En route to ${collection.establishmentName} (${collection.foodName})`
    }
  } else if (status === 'Food Collected' && collection.assignedVolunteerId) {
    const vol = rescueState.volunteers.find(v => v.id === collection.assignedVolunteerId)
    if (vol) {
      vol.status = 'Busy'
      vol.currentTaskSummary = `Transporting ${collection.quantityKg} kg ${collection.foodName} to Central Hub`
    }
  }

  collection.collectionStatus = status
  if (status === 'Food Collected' || status === 'Collection Completed') {
    collection.collectedAt = collection.collectedAt || now
  }
  if (status === 'Collection Completed') {
    collection.completedAt = now
  }
  if (request) {
    request.status = status
  }

  broadcastState()
  return res.json(rescueState)
})

app.post('/api/rescue/distributions', (req, res) => {
  const { inventoryItemId, distributionCentreId, volunteerId, quantityAllocatedKg, beneficiariesServed } = req.body || {}
  const invItem = rescueState.inventory.find(i => i.id === inventoryItemId)
  const centre = rescueState.distributionCentres.find(c => c.id === distributionCentreId)
  if (!invItem || !centre) return res.status(404).json({ message: 'Inventory item or distribution centre not found' })

  const pendingKg = rescueState.distributions
    .filter(d => d.inventoryItemId === invItem.id && d.distributionStatus !== 'Distributed')
    .reduce((sum, d) => sum + d.quantityAllocatedKg, 0)
  const unallocated = Math.max(0, Number((invItem.remainingQuantityKg - pendingKg).toFixed(2)))
  const qty = Number(Math.min(Number(quantityAllocatedKg) || 0, unallocated).toFixed(2))
  if (qty <= 0) return res.status(400).json({ message: 'No unallocated quantity remaining for this item.' })

  const now = new Date().toISOString()
  const volunteer = volunteerId ? rescueState.volunteers.find(v => v.id === volunteerId) : undefined
  if (volunteer) {
    volunteer.activeTaskCount += 1
    volunteer.status = volunteer.activeTaskCount > 1 ? 'Busy' : 'Assigned'
    volunteer.currentTaskSummary = `Deliver ${qty} kg ${invItem.foodName} to ${centre.name}`
  }

  const distId = makeId('dist')
  const beneficiaries = Math.max(1, Math.round(Number(beneficiariesServed) || qty / 0.3))
  rescueState.distributions.unshift({
    id: distId,
    inventoryItemId: invItem.id,
    foodName: invItem.foodName,
    distributionCentreId: centre.id,
    distributionLocation: centre.name,
    latitude: centre.latitude,
    longitude: centre.longitude,
    assignedVolunteerId: volunteer?.id,
    assignedVolunteerName: volunteer?.name,
    quantityAllocatedKg: qty,
    distributionStatus: volunteer ? 'Volunteer Assigned' : 'Awaiting Distribution',
    beneficiariesServed: beneficiaries,
    allocatedAt: now,
  } as never)

  rescueState.notifications.unshift({
    id: makeId('notif'),
    category: volunteer ? 'volunteer_assigned' : 'pending_distribution',
    title: volunteer ? `Distribution volunteer assigned: ${volunteer.name}` : `Distribution allocated to ${centre.name}`,
    message: `${qty} kg of ${invItem.foodName} allocated for ~${beneficiaries} beneficiaries.`,
    severity: 'info',
    read: false,
    createdAt: now,
    relatedTab: 'distribution',
    relatedId: distId,
  } as never)

  broadcastState()
  return res.status(201).json(rescueState)
})

app.post('/api/rescue/distributions/:id/assign', (req, res) => {
  const { id } = req.params
  const { volunteerId } = req.body || {}
  const dist = rescueState.distributions.find(d => d.id === id)
  const volunteer = rescueState.volunteers.find(v => v.id === volunteerId)
  if (!dist || !volunteer) return res.status(404).json({ message: 'Distribution or volunteer not found' })

  if (dist.assignedVolunteerId && dist.assignedVolunteerId !== volunteerId) {
    releaseVolunteer(dist.assignedVolunteerId)
  }
  if (dist.assignedVolunteerId !== volunteerId) {
    volunteer.activeTaskCount += 1
    volunteer.status = volunteer.activeTaskCount > 1 ? 'Busy' : 'Assigned'
    volunteer.currentTaskSummary = `Deliver ${dist.quantityAllocatedKg} kg ${dist.foodName} to ${dist.distributionLocation}`
  }
  dist.assignedVolunteerId = volunteer.id
  dist.assignedVolunteerName = volunteer.name
  if (dist.distributionStatus === 'Awaiting Distribution') {
    dist.distributionStatus = 'Volunteer Assigned'
  }
  broadcastState()
  return res.json(rescueState)
})

app.patch('/api/rescue/distributions/:id/status', (req, res) => {
  const { id } = req.params
  const { status, beneficiariesServed } = req.body || {}
  const dist = rescueState.distributions.find(d => d.id === id)
  if (!dist) return res.status(404).json({ message: 'Distribution not found' })

  const now = new Date().toISOString()
  if (beneficiariesServed && Number(beneficiariesServed) > 0) {
    dist.beneficiariesServed = Number(beneficiariesServed)
  }

  if (status === 'In Transit' && dist.assignedVolunteerId) {
    const vol = rescueState.volunteers.find(v => v.id === dist.assignedVolunteerId)
    if (vol) {
      vol.status = 'Busy'
      vol.currentTaskSummary = `In transit to ${dist.distributionLocation} (${dist.quantityAllocatedKg} kg)`
    }
  }

  if (status === 'Distributed' && dist.distributionStatus !== 'Distributed') {
    const item = rescueState.inventory.find(i => i.id === dist.inventoryItemId)
    if (item) {
      item.distributedQuantityKg = Number(
        Math.min(item.availableQuantityKg, item.distributedQuantityKg + dist.quantityAllocatedKg).toFixed(2),
      )
      item.remainingQuantityKg = Number(Math.max(0, item.availableQuantityKg - item.distributedQuantityKg).toFixed(2))
    }
    releaseVolunteer(dist.assignedVolunteerId, { kg: dist.quantityAllocatedKg })
    dist.distributedAt = now
    rescueState.notifications.unshift({
      id: makeId('notif'),
      category: 'collection_completed',
      title: `Food distributed: ${dist.foodName}`,
      message: `${dist.quantityAllocatedKg} kg delivered to ${dist.distributionLocation} serving ${dist.beneficiariesServed} beneficiaries.`,
      severity: 'success',
      read: false,
      createdAt: now,
      relatedTab: 'distribution',
      relatedId: id,
    } as never)
  }

  dist.distributionStatus = status
  broadcastState()
  return res.json(rescueState)
})

app.post('/api/rescue/notifications/read', (req, res) => {
  const { id } = req.body || {}
  if (id) {
    rescueState.notifications = rescueState.notifications.map(n => (n.id === id ? { ...n, read: true } : n))
  } else {
    rescueState.notifications = rescueState.notifications.map(n => ({ ...n, read: true }))
  }
  broadcastState()
  return res.json(rescueState)
})

app.post('/api/rescue/ngo-requests', (req, res) => {
  const { requestId, ngoName, requestedKg, beneficiaries } = req.body || {}
  const target = rescueState.requests.find(r => r.id === requestId)
  if (!target) return res.status(404).json({ message: 'Donation request not found' })
  const now = new Date().toISOString()
  rescueState.ngoRequests.unshift({
    id: makeId('ngo-req'),
    requestId,
    ngoName: ngoName || 'Hope Foundation',
    requestedKg: Number(requestedKg) || target.quantityKg,
    beneficiaries: Number(beneficiaries) || target.servings,
    distanceKm: '2.6 km',
    status: 'Pending',
    createdAt: now,
  } as never)
  rescueState.notifications.unshift({
    id: makeId('notif'),
    category: 'incoming_request',
    title: `NGO partner request: ${ngoName || 'Hope Foundation'}`,
    message: `Requested ${Number(requestedKg) || target.quantityKg} kg of ${target.foodName}.`,
    severity: 'info',
    read: false,
    createdAt: now,
    relatedTab: 'requests',
    relatedId: requestId,
  } as never)
  broadcastState()
  return res.status(201).json(rescueState)
})

app.patch('/api/rescue/ngo-requests/:id', (req, res) => {
  const { id } = req.params
  const { decision } = req.body || {}
  const ngoReq = rescueState.ngoRequests.find(n => n.id === id)
  if (!ngoReq) return res.status(404).json({ message: 'NGO request not found' })
  ngoReq.status = decision
  if (decision === 'Approved') {
    const reqItem = rescueState.requests.find(r => r.id === ngoReq.requestId)
    if (reqItem && reqItem.status === 'Pending') reqItem.status = 'Accepted'
  }
  broadcastState()
  return res.json(rescueState)
})

// Legacy endpoint compatibility
app.get('/api/donations', (_req, res) => res.json(rescueState.requests))
app.post('/api/donations', (req, res) => {
  const { title, category, quantity, unit } = req.body || {}
  if (!title || !category || !quantity || Number(quantity) <= 0) {
    return res.status(400).json({ message: 'Title, category, and a positive quantity are required.' })
  }
  const created = { id: makeId('req'), title, category, quantity: Number(quantity), unit: unit || 'kg', status: 'Available' }
  return res.status(201).json(created)
})

const port = Number(process.env.PORT || 3001)
app.listen(port, () => console.log(`FoodBridge Control Centre API running on http://localhost:${port}`))
