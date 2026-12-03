var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();
var app = express();
app.use(cors());
app.use(express.json());
var minsFromNow = function (offsetMinutes) {
    return new Date(Date.now() + offsetMinutes * 60000).toISOString();
};
function makeId(prefix) {
    return "".concat(prefix, "-").concat(Date.now(), "-").concat(Math.random().toString(36).slice(2, 7));
}
function normalizeKg(quantity, unit) {
    var safe = Math.max(0, Number(quantity) || 0);
    if (unit === 'kg')
        return Number(safe.toFixed(2));
    if (unit === 'servings')
        return Number((safe * 0.35).toFixed(2));
    return Number((safe * 0.45).toFixed(2));
}
function haversineKm(lat1, lon1, lat2, lon2) {
    var toRad = function (deg) { return (deg * Math.PI) / 180; };
    var R = 6371;
    var dLat = toRad(lat2 - lat1);
    var dLon = toRad(lon2 - lon1);
    var a = Math.pow(Math.sin(dLat / 2), 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.pow(Math.sin(dLon / 2), 2);
    return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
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
    };
}
var rescueState = buildInitialState();
var sseClients = new Set();
function broadcastState() {
    rescueState.lastUpdated = new Date().toISOString();
    var payload = "data: ".concat(JSON.stringify(rescueState), "\n\n");
    sseClients.forEach(function (client) {
        client.write(payload);
    });
}
function releaseVolunteer(volunteerId, completeStats) {
    if (!volunteerId)
        return;
    rescueState.volunteers = rescueState.volunteers.map(function (v) {
        if (v.id !== volunteerId)
            return v;
        var nextActive = Math.max(0, v.activeTaskCount - 1);
        return __assign(__assign({}, v), { activeTaskCount: nextActive, completedAssignments: completeStats ? v.completedAssignments + 1 : v.completedAssignments, totalKgRescued: (completeStats === null || completeStats === void 0 ? void 0 : completeStats.kg) ? Number((v.totalKgRescued + completeStats.kg).toFixed(2)) : v.totalKgRescued, status: nextActive === 0 ? 'Available' : 'Busy', currentTaskSummary: nextActive === 0 ? undefined : v.currentTaskSummary });
    });
}
app.get('/api/health', function (_req, res) { return res.json({ status: 'ok', demo: true, realtime: 'sse' }); });
app.get('/api/rescue/state', function (_req, res) {
    res.json(rescueState);
});
app.get('/api/rescue/stream', function (req, res) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
    res.write("data: ".concat(JSON.stringify(rescueState), "\n\n"));
    sseClients.add(res);
    req.on('close', function () {
        sseClients.delete(res);
    });
});
app.post('/api/rescue/requests', function (req, res) {
    var input = req.body || {};
    if (!input.foodName || !input.availableQuantity || Number(input.availableQuantity) <= 0 || !input.pickupLocation) {
        return res.status(400).json({ message: 'Food name, positive quantity, and pickup location are required.' });
    }
    var now = new Date().toISOString();
    var unit = input.quantityUnit || 'kg';
    var quantityKg = normalizeKg(input.availableQuantity, unit);
    var lat = Number(input.latitude) || 12.9716;
    var lng = Number(input.longitude) || 77.5946;
    var pool = rescueState.volunteers.filter(function (v) { return v.status === 'Available'; });
    var candidates = pool.length > 0 ? pool : rescueState.volunteers;
    var minDist = candidates.length > 0 ? Math.min.apply(Math, candidates.map(function (v) { return haversineKm(lat, lng, v.latitude, v.longitude); })) : 3;
    var estMins = Math.max(12, Math.round(minDist * 4.5 + 10));
    var requestId = makeId('req');
    var newReq = {
        id: requestId,
        establishmentName: String(input.establishmentName || 'Green Spoon Restaurant').trim(),
        establishmentType: input.establishmentType || 'Restaurant',
        foodName: String(input.foodName).trim(),
        foodCategory: input.foodCategory || 'Cooked meals',
        foodType: input.foodType || 'Vegetarian',
        availableQuantity: Number(input.availableQuantity),
        quantityUnit: unit,
        quantityKg: quantityKg,
        servings: Number(input.servings) || Math.max(1, Math.round(quantityKg / 0.3)),
        pickupLocation: String(input.pickupLocation).trim(),
        city: String(input.city || 'Bengaluru').trim(),
        latitude: lat,
        longitude: lng,
        requestTime: now,
        preparationTime: input.preparationTime || new Date(Date.now() - 45 * 60000).toISOString(),
        safeConsumptionDeadline: input.safeConsumptionDeadline || new Date(Date.now() + 4 * 3600000).toISOString(),
        storageConditions: input.storageConditions || 'Room temperature',
        estimatedCollectionMinutes: estMins,
        status: 'Pending',
        notes: input.notes,
        imageUrl: input.imageUrl,
        donorContact: input.donorContact || '+91 98765 43210',
    };
    var quantityLabel = "".concat(newReq.availableQuantity, " ").concat(newReq.quantityUnit).concat(newReq.quantityUnit !== 'kg' ? " (".concat(quantityKg, " kg)") : '');
    var newCollection = {
        id: makeId('col'),
        requestId: requestId,
        foodName: newReq.foodName,
        establishmentName: newReq.establishmentName,
        donorLocation: "".concat(newReq.pickupLocation, ", ").concat(newReq.city),
        latitude: lat,
        longitude: lng,
        quantityKg: quantityKg,
        quantityLabel: quantityLabel,
        collectionStatus: 'Pending',
        addedToInventory: false,
    };
    var minsLeft = Math.round((new Date(newReq.safeConsumptionDeadline).getTime() - Date.now()) / 60000);
    var isCritical = minsLeft <= 150;
    rescueState.requests.unshift(newReq);
    rescueState.collections.unshift(newCollection);
    rescueState.notifications.unshift({
        id: makeId('notif'),
        category: isCritical ? 'urgent_collection' : 'incoming_request',
        title: isCritical ? "CRITICAL food request: ".concat(newReq.foodName) : "New food request from ".concat(newReq.establishmentName),
        message: "".concat(quantityLabel, " at ").concat(newReq.pickupLocation, ", ").concat(newReq.city, "."),
        severity: isCritical ? 'critical' : 'info',
        read: false,
        createdAt: now,
        relatedTab: 'requests',
        relatedId: requestId,
    });
    broadcastState();
    return res.status(201).json(rescueState);
});
app.patch('/api/rescue/requests/:id/status', function (req, res) {
    var id = req.params.id;
    var status = (req.body || {}).status;
    var target = rescueState.requests.find(function (r) { return r.id === id; });
    if (!target)
        return res.status(404).json({ message: 'Request not found' });
    if (status === 'Declined' && target.assignedVolunteerId) {
        releaseVolunteer(target.assignedVolunteerId);
    }
    target.status = status;
    if (status === 'Declined') {
        rescueState.collections = rescueState.collections.filter(function (c) { return c.requestId !== id || c.addedToInventory; });
    }
    rescueState.notifications.unshift({
        id: makeId('notif'),
        category: 'incoming_request',
        title: status === 'Accepted' ? "Request accepted: ".concat(target.foodName) : "Request declined: ".concat(target.foodName),
        message: "".concat(target.establishmentName, " (").concat(target.quantityKg, " kg) updated to ").concat(status, "."),
        severity: status === 'Accepted' ? 'success' : 'info',
        read: false,
        createdAt: new Date().toISOString(),
        relatedTab: status === 'Accepted' ? 'collections' : 'requests',
        relatedId: id,
    });
    broadcastState();
    return res.json(rescueState);
});
app.post('/api/rescue/collections/assign', function (req, res) {
    var _a = req.body || {}, requestId = _a.requestId, volunteerId = _a.volunteerId;
    var request = rescueState.requests.find(function (r) { return r.id === requestId; });
    var volunteer = rescueState.volunteers.find(function (v) { return v.id === volunteerId; });
    if (!request || !volunteer)
        return res.status(404).json({ message: 'Request or volunteer not found' });
    var now = new Date().toISOString();
    var prevId = request.assignedVolunteerId;
    if (prevId && prevId !== volunteerId) {
        releaseVolunteer(prevId);
    }
    if (prevId !== volunteerId) {
        volunteer.activeTaskCount += 1;
        volunteer.status = volunteer.activeTaskCount > 1 ? 'Busy' : 'Assigned';
        volunteer.currentTaskSummary = "Collect: ".concat(request.foodName, " (").concat(request.establishmentName, ")");
    }
    request.assignedVolunteerId = volunteerId;
    request.assignedAt = request.assignedAt || now;
    if (request.status === 'Pending' || request.status === 'Accepted') {
        request.status = 'Assigned';
    }
    var existingCol = rescueState.collections.find(function (c) { return c.requestId === requestId; });
    if (existingCol) {
        existingCol.assignedVolunteerId = volunteerId;
        existingCol.assignedVolunteerName = volunteer.name;
        existingCol.assignmentTime = existingCol.assignmentTime || now;
        if (existingCol.collectionStatus === 'Pending')
            existingCol.collectionStatus = 'Assigned';
    }
    rescueState.notifications.unshift({
        id: makeId('notif'),
        category: 'volunteer_assigned',
        title: prevId && prevId !== volunteerId ? "Volunteer reassigned: ".concat(volunteer.name) : "Volunteer assigned: ".concat(volunteer.name),
        message: "Assigned to collect ".concat(request.foodName, " (").concat(request.quantityKg, " kg) from ").concat(request.establishmentName, "."),
        severity: 'info',
        read: false,
        createdAt: now,
        relatedTab: 'collections',
        relatedId: requestId,
    });
    broadcastState();
    return res.json(rescueState);
});
app.patch('/api/rescue/collections/:id/status', function (req, res) {
    var id = req.params.id;
    var status = (req.body || {}).status;
    var collection = rescueState.collections.find(function (c) { return c.id === id; });
    if (!collection)
        return res.status(404).json({ message: 'Collection not found' });
    var now = new Date().toISOString();
    var request = rescueState.requests.find(function (r) { return r.id === collection.requestId; });
    var shouldAddToInventory = (status === 'Food Collected' || status === 'Collection Completed') && !collection.addedToInventory;
    if (shouldAddToInventory) {
        var invId = makeId('inv');
        rescueState.inventory.unshift({
            id: invId,
            requestId: collection.requestId,
            collectionId: collection.id,
            foodName: collection.foodName,
            foodCategory: (request === null || request === void 0 ? void 0 : request.foodCategory) || 'Cooked meals',
            establishmentName: collection.establishmentName,
            quantityCollectedKg: collection.quantityKg,
            quantityLabel: collection.quantityLabel,
            collectionTime: now,
            safeConsumptionDeadline: (request === null || request === void 0 ? void 0 : request.safeConsumptionDeadline) || new Date(Date.now() + 4 * 3600000).toISOString(),
            storageConditions: (request === null || request === void 0 ? void 0 : request.storageConditions) || 'Keep refrigerated',
            availableQuantityKg: collection.quantityKg,
            distributedQuantityKg: 0,
            remainingQuantityKg: collection.quantityKg,
        });
        collection.addedToInventory = true;
        rescueState.notifications.unshift({
            id: makeId('notif'),
            category: 'pending_distribution',
            title: "Added to Central Inventory: ".concat(collection.foodName),
            message: "".concat(collection.quantityKg, " kg collected from ").concat(collection.establishmentName, " and awaiting distribution."),
            severity: 'success',
            read: false,
            createdAt: now,
            relatedTab: 'inventory',
            relatedId: invId,
        });
    }
    if (status === 'Collection Completed' && collection.collectionStatus !== 'Collection Completed') {
        releaseVolunteer(collection.assignedVolunteerId, { kg: collection.quantityKg });
        rescueState.notifications.unshift({
            id: makeId('notif'),
            category: 'collection_completed',
            title: "Collection completed: ".concat(collection.foodName),
            message: "".concat(collection.assignedVolunteerName || 'Volunteer', " completed pickup of ").concat(collection.quantityKg, " kg from ").concat(collection.establishmentName, "."),
            severity: 'success',
            read: false,
            createdAt: now,
            relatedTab: 'inventory',
            relatedId: collection.id,
        });
    }
    else if (status === 'Volunteer On The Way' && collection.assignedVolunteerId) {
        var vol = rescueState.volunteers.find(function (v) { return v.id === collection.assignedVolunteerId; });
        if (vol) {
            vol.status = 'Busy';
            vol.currentTaskSummary = "En route to ".concat(collection.establishmentName, " (").concat(collection.foodName, ")");
        }
    }
    else if (status === 'Food Collected' && collection.assignedVolunteerId) {
        var vol = rescueState.volunteers.find(function (v) { return v.id === collection.assignedVolunteerId; });
        if (vol) {
            vol.status = 'Busy';
            vol.currentTaskSummary = "Transporting ".concat(collection.quantityKg, " kg ").concat(collection.foodName, " to Central Hub");
        }
    }
    collection.collectionStatus = status;
    if (status === 'Food Collected' || status === 'Collection Completed') {
        collection.collectedAt = collection.collectedAt || now;
    }
    if (status === 'Collection Completed') {
        collection.completedAt = now;
    }
    if (request) {
        request.status = status;
    }
    broadcastState();
    return res.json(rescueState);
});
app.post('/api/rescue/distributions', function (req, res) {
    var _a = req.body || {}, inventoryItemId = _a.inventoryItemId, distributionCentreId = _a.distributionCentreId, volunteerId = _a.volunteerId, quantityAllocatedKg = _a.quantityAllocatedKg, beneficiariesServed = _a.beneficiariesServed;
    var invItem = rescueState.inventory.find(function (i) { return i.id === inventoryItemId; });
    var centre = rescueState.distributionCentres.find(function (c) { return c.id === distributionCentreId; });
    if (!invItem || !centre)
        return res.status(404).json({ message: 'Inventory item or distribution centre not found' });
    var pendingKg = rescueState.distributions
        .filter(function (d) { return d.inventoryItemId === invItem.id && d.distributionStatus !== 'Distributed'; })
        .reduce(function (sum, d) { return sum + d.quantityAllocatedKg; }, 0);
    var unallocated = Math.max(0, Number((invItem.remainingQuantityKg - pendingKg).toFixed(2)));
    var qty = Number(Math.min(Number(quantityAllocatedKg) || 0, unallocated).toFixed(2));
    if (qty <= 0)
        return res.status(400).json({ message: 'No unallocated quantity remaining for this item.' });
    var now = new Date().toISOString();
    var volunteer = volunteerId ? rescueState.volunteers.find(function (v) { return v.id === volunteerId; }) : undefined;
    if (volunteer) {
        volunteer.activeTaskCount += 1;
        volunteer.status = volunteer.activeTaskCount > 1 ? 'Busy' : 'Assigned';
        volunteer.currentTaskSummary = "Deliver ".concat(qty, " kg ").concat(invItem.foodName, " to ").concat(centre.name);
    }
    var distId = makeId('dist');
    var beneficiaries = Math.max(1, Math.round(Number(beneficiariesServed) || qty / 0.3));
    rescueState.distributions.unshift({
        id: distId,
        inventoryItemId: invItem.id,
        foodName: invItem.foodName,
        distributionCentreId: centre.id,
        distributionLocation: centre.name,
        latitude: centre.latitude,
        longitude: centre.longitude,
        assignedVolunteerId: volunteer === null || volunteer === void 0 ? void 0 : volunteer.id,
        assignedVolunteerName: volunteer === null || volunteer === void 0 ? void 0 : volunteer.name,
        quantityAllocatedKg: qty,
        distributionStatus: volunteer ? 'Volunteer Assigned' : 'Awaiting Distribution',
        beneficiariesServed: beneficiaries,
        allocatedAt: now,
    });
    rescueState.notifications.unshift({
        id: makeId('notif'),
        category: volunteer ? 'volunteer_assigned' : 'pending_distribution',
        title: volunteer ? "Distribution volunteer assigned: ".concat(volunteer.name) : "Distribution allocated to ".concat(centre.name),
        message: "".concat(qty, " kg of ").concat(invItem.foodName, " allocated for ~").concat(beneficiaries, " beneficiaries."),
        severity: 'info',
        read: false,
        createdAt: now,
        relatedTab: 'distribution',
        relatedId: distId,
    });
    broadcastState();
    return res.status(201).json(rescueState);
});
app.post('/api/rescue/distributions/:id/assign', function (req, res) {
    var id = req.params.id;
    var volunteerId = (req.body || {}).volunteerId;
    var dist = rescueState.distributions.find(function (d) { return d.id === id; });
    var volunteer = rescueState.volunteers.find(function (v) { return v.id === volunteerId; });
    if (!dist || !volunteer)
        return res.status(404).json({ message: 'Distribution or volunteer not found' });
    if (dist.assignedVolunteerId && dist.assignedVolunteerId !== volunteerId) {
        releaseVolunteer(dist.assignedVolunteerId);
    }
    if (dist.assignedVolunteerId !== volunteerId) {
        volunteer.activeTaskCount += 1;
        volunteer.status = volunteer.activeTaskCount > 1 ? 'Busy' : 'Assigned';
        volunteer.currentTaskSummary = "Deliver ".concat(dist.quantityAllocatedKg, " kg ").concat(dist.foodName, " to ").concat(dist.distributionLocation);
    }
    dist.assignedVolunteerId = volunteer.id;
    dist.assignedVolunteerName = volunteer.name;
    if (dist.distributionStatus === 'Awaiting Distribution') {
        dist.distributionStatus = 'Volunteer Assigned';
    }
    broadcastState();
    return res.json(rescueState);
});
app.patch('/api/rescue/distributions/:id/status', function (req, res) {
    var id = req.params.id;
    var _a = req.body || {}, status = _a.status, beneficiariesServed = _a.beneficiariesServed;
    var dist = rescueState.distributions.find(function (d) { return d.id === id; });
    if (!dist)
        return res.status(404).json({ message: 'Distribution not found' });
    var now = new Date().toISOString();
    if (beneficiariesServed && Number(beneficiariesServed) > 0) {
        dist.beneficiariesServed = Number(beneficiariesServed);
    }
    if (status === 'In Transit' && dist.assignedVolunteerId) {
        var vol = rescueState.volunteers.find(function (v) { return v.id === dist.assignedVolunteerId; });
        if (vol) {
            vol.status = 'Busy';
            vol.currentTaskSummary = "In transit to ".concat(dist.distributionLocation, " (").concat(dist.quantityAllocatedKg, " kg)");
        }
    }
    if (status === 'Distributed' && dist.distributionStatus !== 'Distributed') {
        var item = rescueState.inventory.find(function (i) { return i.id === dist.inventoryItemId; });
        if (item) {
            item.distributedQuantityKg = Number(Math.min(item.availableQuantityKg, item.distributedQuantityKg + dist.quantityAllocatedKg).toFixed(2));
            item.remainingQuantityKg = Number(Math.max(0, item.availableQuantityKg - item.distributedQuantityKg).toFixed(2));
        }
        releaseVolunteer(dist.assignedVolunteerId, { kg: dist.quantityAllocatedKg });
        dist.distributedAt = now;
        rescueState.notifications.unshift({
            id: makeId('notif'),
            category: 'collection_completed',
            title: "Food distributed: ".concat(dist.foodName),
            message: "".concat(dist.quantityAllocatedKg, " kg delivered to ").concat(dist.distributionLocation, " serving ").concat(dist.beneficiariesServed, " beneficiaries."),
            severity: 'success',
            read: false,
            createdAt: now,
            relatedTab: 'distribution',
            relatedId: id,
        });
    }
    dist.distributionStatus = status;
    broadcastState();
    return res.json(rescueState);
});
app.post('/api/rescue/notifications/read', function (req, res) {
    var id = (req.body || {}).id;
    if (id) {
        rescueState.notifications = rescueState.notifications.map(function (n) { return (n.id === id ? __assign(__assign({}, n), { read: true }) : n); });
    }
    else {
        rescueState.notifications = rescueState.notifications.map(function (n) { return (__assign(__assign({}, n), { read: true })); });
    }
    broadcastState();
    return res.json(rescueState);
});
app.post('/api/rescue/ngo-requests', function (req, res) {
    var _a = req.body || {}, requestId = _a.requestId, ngoName = _a.ngoName, requestedKg = _a.requestedKg, beneficiaries = _a.beneficiaries;
    var target = rescueState.requests.find(function (r) { return r.id === requestId; });
    if (!target)
        return res.status(404).json({ message: 'Donation request not found' });
    var now = new Date().toISOString();
    rescueState.ngoRequests.unshift({
        id: makeId('ngo-req'),
        requestId: requestId,
        ngoName: ngoName || 'Hope Foundation',
        requestedKg: Number(requestedKg) || target.quantityKg,
        beneficiaries: Number(beneficiaries) || target.servings,
        distanceKm: '2.6 km',
        status: 'Pending',
        createdAt: now,
    });
    rescueState.notifications.unshift({
        id: makeId('notif'),
        category: 'incoming_request',
        title: "NGO partner request: ".concat(ngoName || 'Hope Foundation'),
        message: "Requested ".concat(Number(requestedKg) || target.quantityKg, " kg of ").concat(target.foodName, "."),
        severity: 'info',
        read: false,
        createdAt: now,
        relatedTab: 'requests',
        relatedId: requestId,
    });
    broadcastState();
    return res.status(201).json(rescueState);
});
app.patch('/api/rescue/ngo-requests/:id', function (req, res) {
    var id = req.params.id;
    var decision = (req.body || {}).decision;
    var ngoReq = rescueState.ngoRequests.find(function (n) { return n.id === id; });
    if (!ngoReq)
        return res.status(404).json({ message: 'NGO request not found' });
    ngoReq.status = decision;
    if (decision === 'Approved') {
        var reqItem = rescueState.requests.find(function (r) { return r.id === ngoReq.requestId; });
        if (reqItem && reqItem.status === 'Pending')
            reqItem.status = 'Accepted';
    }
    broadcastState();
    return res.json(rescueState);
});
// Legacy endpoint compatibility
app.get('/api/donations', function (_req, res) { return res.json(rescueState.requests); });
app.post('/api/donations', function (req, res) {
    var _a = req.body || {}, title = _a.title, category = _a.category, quantity = _a.quantity, unit = _a.unit;
    if (!title || !category || !quantity || Number(quantity) <= 0) {
        return res.status(400).json({ message: 'Title, category, and a positive quantity are required.' });
    }
    var created = { id: makeId('req'), title: title, category: category, quantity: Number(quantity), unit: unit || 'kg', status: 'Available' };
    return res.status(201).json(created);
});
var port = Number(process.env.PORT || 3001);
app.listen(port, function () { return console.log("FoodBridge Control Centre API running on http://localhost:".concat(port)); });
