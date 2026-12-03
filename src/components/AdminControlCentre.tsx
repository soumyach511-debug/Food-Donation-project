import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Archive,
  Bell,
  Bike,
  Box,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock3,
  Eye,
  Flame,
  HeartHandshake,
  MapPin,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ThermometerSnowflake,
  Truck,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useRescue } from '../context/RescueContext'
import {
  assessUrgency,
  formatDateTimeShort,
  formatMinutesCompact,
  haversineKm,
} from '../lib/rescueEngine'
import type {
  CollectionStatus,
  DistributionStatus,
  EstablishmentType,
  FoodRequest,
  InventoryItem,
  NotificationCategory,
  UrgencyLevel,
  Volunteer,
} from '../types'
import { ControlCentreMap } from './ControlCentreMap'

export type ControlCentreTab =
  | 'overview'
  | 'requests'
  | 'volunteers'
  | 'collections'
  | 'inventory'
  | 'distribution'
  | 'map'
  | 'notifications'

interface AdminControlCentreProps {
  activeTab: ControlCentreTab
  onTabChange: (tab: ControlCentreTab) => void
  notify: (text: string) => void
}

const COLLECTION_STATUSES: CollectionStatus[] = [
  'Pending',
  'Assigned',
  'Volunteer On The Way',
  'Food Collected',
  'Collection Completed',
]

const NEXT_COLLECTION_ACTION: Partial<Record<CollectionStatus, { next: CollectionStatus; label: string }>> = {
  Assigned: { next: 'Volunteer On The Way', label: 'Start Pickup' },
  'Volunteer On The Way': { next: 'Food Collected', label: 'Mark Collected' },
  'Food Collected': { next: 'Collection Completed', label: 'Complete Collection' },
}

const NOTIFICATION_CATEGORY_LABEL: Record<NotificationCategory, string> = {
  incoming_request: 'Incoming Request',
  urgent_collection: 'Urgent Collection',
  volunteer_assigned: 'Volunteer Assigned',
  collection_completed: 'Collection Completed',
  deadline_warning: 'Deadline Warning',
  pending_distribution: 'Pending Distribution',
}

export function AdminControlCentre({ activeTab, onTabChange, notify }: AdminControlCentreProps) {
  const {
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
    respondNgoRequest,
    resetDemoData,
  } = useRescue()

  // Filters & interactive controls
  const [reqSearch, setReqSearch] = useState('')
  const [reqUrgencyFilter, setReqUrgencyFilter] = useState<'All' | UrgencyLevel>('All')
  const [reqStatusFilter, setReqStatusFilter] = useState<string>('All')
  const [reqEstFilter, setReqEstFilter] = useState<string>('All')

  const [volFilter, setVolFilter] = useState<'All' | 'Available' | 'Assigned' | 'Busy' | 'Completed'>('All')
  const [colStatusFilter, setColStatusFilter] = useState<'All' | CollectionStatus>('All')
  const [invFilter, setInvFilter] = useState<'All' | 'Awaiting' | 'Expiring' | 'Distributed'>('All')
  const [distFilter, setDistFilter] = useState<'All' | DistributionStatus>('All')
  const [notifFilter, setNotifFilter] = useState<'All' | 'Unread' | NotificationCategory>('All')

  // Modals & drawers
  const [assignTarget, setAssignTarget] = useState<
    | { kind: 'request'; request: FoodRequest }
    | { kind: 'distribution'; distributionId: string; title: string; lat: number; lng: number; currentVolId?: string }
    | null
  >(null)
  const [selectedVolunteer, setSelectedVolunteer] = useState<Volunteer | null>(null)
  const [allocateTarget, setAllocateTarget] = useState<InventoryItem | null>(null)
  const [focusedMapRequestId, setFocusedMapRequestId] = useState<string | null>(null)
  const [quickRequestModal, setQuickRequestModal] = useState(false)
  const [completeDistModal, setCompleteDistModal] = useState<{
    id: string
    foodName: string
    location: string
    beneficiaries: number
  } | null>(null)

  // Compute urgency assessments for all requests once
  const enrichedRequests = useMemo(() => {
    return state.requests
      .map(req => ({
        request: req,
        urgency: assessUrgency(req),
        volunteer: state.volunteers.find(v => v.id === req.assignedVolunteerId),
      }))
      .sort((a, b) => {
        const order: Record<UrgencyLevel, number> = { Critical: 0, High: 1, Normal: 2 }
        if (order[a.urgency.level] !== order[b.urgency.level]) {
          return order[a.urgency.level] - order[b.urgency.level]
        }
        return new Date(b.request.requestTime).getTime() - new Date(a.request.requestTime).getTime()
      })
  }, [state.requests, state.volunteers])

  const filteredRequests = useMemo(() => {
    const q = reqSearch.trim().toLowerCase()
    return enrichedRequests.filter(({ request, urgency }) => {
      if (reqUrgencyFilter !== 'All' && urgency.level !== reqUrgencyFilter) return false
      if (reqStatusFilter !== 'All' && request.status !== reqStatusFilter) return false
      if (reqEstFilter !== 'All' && request.establishmentType !== reqEstFilter) return false
      if (q) {
        const hay = `${request.establishmentName} ${request.foodName} ${request.foodCategory} ${request.pickupLocation}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [enrichedRequests, reqEstFilter, reqSearch, reqStatusFilter, reqUrgencyFilter])

  const volunteerMetrics = useMemo(() => {
    const available = state.volunteers.filter(v => v.status === 'Available').length
    const assigned = state.volunteers.filter(v => v.status === 'Assigned').length
    const busy = state.volunteers.filter(v => v.status === 'Busy').length
    const completed = state.volunteers.reduce((s, v) => s + v.completedAssignments, 0)
    return { available, assigned, busy, completed }
  }, [state.volunteers])

  const filteredVolunteers = useMemo(() => {
    if (volFilter === 'All') return state.volunteers
    if (volFilter === 'Completed') return [...state.volunteers].sort((a, b) => b.completedAssignments - a.completedAssignments)
    return state.volunteers.filter(v => v.status === volFilter)
  }, [state.volunteers, volFilter])

  const filteredCollections = useMemo(() => {
    if (colStatusFilter === 'All') return state.collections
    return state.collections.filter(c => c.collectionStatus === colStatusFilter)
  }, [colStatusFilter, state.collections])

  const getUnallocatedKg = (item: InventoryItem) => {
    const pendingAllocated = state.distributions
      .filter(d => d.inventoryItemId === item.id && d.distributionStatus !== 'Distributed')
      .reduce((sum, d) => sum + d.quantityAllocatedKg, 0)
    return Number(Math.max(0, item.remainingQuantityKg - pendingAllocated).toFixed(2))
  }

  const filteredInventory = useMemo(() => {
    const now = Date.now()
    return state.inventory.filter(item => {
      if (invFilter === 'Awaiting') return item.remainingQuantityKg > 0
      if (invFilter === 'Distributed') return item.remainingQuantityKg === 0
      if (invFilter === 'Expiring') {
        const minsLeft = (new Date(item.safeConsumptionDeadline).getTime() - now) / 60_000
        return item.remainingQuantityKg > 0 && minsLeft <= 180
      }
      return true
    })
  }, [invFilter, state.inventory])

  const filteredDistributions = useMemo(() => {
    if (distFilter === 'All') return state.distributions
    return state.distributions.filter(d => d.distributionStatus === distFilter)
  }, [distFilter, state.distributions])

  const filteredNotifications = useMemo(() => {
    return state.notifications.filter(n => {
      if (notifFilter === 'All') return true
      if (notifFilter === 'Unread') return !n.read
      return n.category === notifFilter
    })
  }, [notifFilter, state.notifications])

  // Charts data
  const urgencyChartData = useMemo(() => {
    const counts = { Critical: 0, High: 0, Normal: 0 }
    enrichedRequests.forEach(({ request, urgency }) => {
      if (request.status !== 'Declined') counts[urgency.level] += 1
    })
    return [
      { name: 'Critical', value: counts.Critical, color: '#dc2626' },
      { name: 'High', value: counts.High, color: '#e9763c' },
      { name: 'Normal', value: counts.Normal, color: '#176b4d' },
    ]
  }, [enrichedRequests])

  const pipelineChartData = useMemo(() => {
    return [
      { stage: 'Pending', count: state.requests.filter(r => r.status === 'Pending').length },
      { stage: 'Accepted', count: state.requests.filter(r => r.status === 'Accepted').length },
      {
        stage: 'Collecting',
        count: state.collections.filter(
          c => c.collectionStatus === 'Assigned' || c.collectionStatus === 'Volunteer On The Way',
        ).length,
      },
      { stage: 'In Inventory', count: state.inventory.filter(i => i.remainingQuantityKg > 0).length },
      { stage: 'Distributed', count: state.distributions.filter(d => d.distributionStatus === 'Distributed').length },
    ]
  }, [state.collections, state.distributions, state.inventory, state.requests])

  const unreadCount = state.notifications.filter(n => !n.read).length

  const statCards: {
    label: string
    value: string | number
    sub: string
    icon: React.ReactNode
    tone?: 'danger' | 'warn' | 'green'
    onClick: () => void
  }[] = [
    {
      label: 'Total Incoming Requests',
      value: stats.totalIncomingRequests,
      sub: 'All establishments',
      icon: <PackageCheck size={19} />,
      onClick: () => {
        setReqStatusFilter('All')
        setReqUrgencyFilter('All')
        onTabChange('requests')
      },
    },
    {
      label: 'Pending Requests',
      value: stats.pendingRequests,
      sub: 'Awaiting review',
      icon: <Clock3 size={19} />,
      tone: stats.pendingRequests > 0 ? 'warn' : 'green',
      onClick: () => {
        setReqStatusFilter('Pending')
        setReqUrgencyFilter('All')
        onTabChange('requests')
      },
    },
    {
      label: 'Urgent Requests',
      value: stats.urgentRequests,
      sub: 'Critical & High priority',
      icon: <Flame size={19} />,
      tone: stats.urgentRequests > 0 ? 'danger' : 'green',
      onClick: () => {
        setReqStatusFilter('All')
        setReqUrgencyFilter('Critical')
        onTabChange('requests')
      },
    },
    {
      label: 'Accepted Requests',
      value: stats.acceptedRequests,
      sub: 'Approved for rescue',
      icon: <CheckCircle2 size={19} />,
      tone: 'green',
      onClick: () => {
        setReqStatusFilter('Accepted')
        setReqUrgencyFilter('All')
        onTabChange('requests')
      },
    },
    {
      label: 'Volunteers Assigned',
      value: stats.volunteersAssigned,
      sub: `${volunteerMetrics.available} available now`,
      icon: <Bike size={19} />,
      onClick: () => {
        setVolFilter('Assigned')
        onTabChange('volunteers')
      },
    },
    {
      label: 'Food Collected',
      value: `${stats.foodCollectedKg} kg`,
      sub: `${state.inventory.length} central batches`,
      icon: <Box size={19} />,
      tone: 'green',
      onClick: () => {
        setInvFilter('All')
        onTabChange('inventory')
      },
    },
    {
      label: 'Awaiting Distribution',
      value: `${stats.foodAwaitingDistributionKg} kg`,
      sub: 'Ready in central inventory',
      icon: <Archive size={19} />,
      tone: stats.foodAwaitingDistributionKg > 0 ? 'warn' : 'green',
      onClick: () => {
        setInvFilter('Awaiting')
        onTabChange('inventory')
      },
    },
    {
      label: 'Food Distributed',
      value: `${stats.foodDistributedKg} kg`,
      sub: 'Verified deliveries',
      icon: <Truck size={19} />,
      tone: 'green',
      onClick: () => {
        setDistFilter('Distributed')
        onTabChange('distribution')
      },
    },
    {
      label: 'Beneficiaries Helped',
      value: stats.totalBeneficiariesHelped.toLocaleString(),
      sub: 'Community meals served',
      icon: <HeartHandshake size={19} />,
      tone: 'green',
      onClick: () => {
        setDistFilter('All')
        onTabChange('distribution')
      },
    },
  ]

  const jumpToMap = (requestId: string) => {
    setFocusedMapRequestId(requestId)
    onTabChange('map')
  }

  return (
    <div className="cc-root">
      {/* Control Centre Top Banner */}
      <div className="cc-header-banner">
        <div>
          <div className="cc-live-pill">
            <span className="cc-live-dot" />
            CENTRAL FOOD RESCUE CONTROL CENTRE · LIVE SYNC ({realtimeMode.toUpperCase()})
          </div>
          <h2>Unified Rescue Operations Hub</h2>
          <p>
            Monitor incoming donations from restaurants, hotels, bakeries, marriage halls & supermarkets,
            auto-detect urgency, dispatch volunteers, track central inventory, and monitor distributions in real time.
          </p>
        </div>
        <div className="cc-header-actions">
          <button className="btn btn-light btn-small" onClick={() => setQuickRequestModal(true)}>
            <Plus size={15} /> Log Incoming Request
          </button>
          <button
            className="btn btn-outline btn-small cc-reset-btn"
            onClick={() => {
              resetDemoData()
              notify('Control Centre operational state reset to live seed')
            }}
            title="Reset demo workflow"
          >
            <RefreshCw size={14} /> Reset Demo
          </button>
        </div>
      </div>

      {/* Sub-navigation bar */}
      <div className="cc-tabs" role="tablist" aria-label="Control Centre Sections">
        {(
          [
            ['overview', 'Overview'],
            ['requests', `Live Requests (${state.requests.length})`],
            ['volunteers', `Volunteers (${state.volunteers.length})`],
            ['collections', `Collection Tracking (${state.collections.length})`],
            ['inventory', `Central Inventory (${state.inventory.length})`],
            ['distribution', `Distribution (${state.distributions.length})`],
            ['map', 'Rescue Map'],
            ['notifications', `Notifications${unreadCount > 0 ? ` (${unreadCount})` : ''}`],
          ] as [ControlCentreTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={activeTab === key}
            className={activeTab === key ? 'cc-tab active' : 'cc-tab'}
            onClick={() => onTabChange(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 7. CENTRAL DASHBOARD STATISTICS (Interactive 9-KPI grid) */}
      <section className="cc-kpi-grid" aria-label="Central Dashboard Statistics">
        {statCards.map(card => (
          <button
            type="button"
            key={card.label}
            className={`cc-kpi-card ${card.tone || ''}`}
            onClick={card.onClick}
          >
            <div className="cc-kpi-icon">{card.icon}</div>
            <div className="cc-kpi-body">
              <strong>{card.value}</strong>
              <span>{card.label}</span>
              <small>{card.sub}</small>
            </div>
          </button>
        ))}
      </section>

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="cc-overview">
          {/* Urgent Action Banner if Critical requests exist */}
          {enrichedRequests.some(e => e.urgency.level === 'Critical' && e.request.status !== 'Collection Completed' && e.request.status !== 'Declined') && (
            <div className="cc-urgent-banner">
              <div className="cc-urgent-banner-left">
                <ShieldAlert size={22} />
                <div>
                  <strong>Critical Rescue Alert — Immediate Dispatch Recommended</strong>
                  <span>
                    {
                      enrichedRequests.filter(
                        e =>
                          e.urgency.level === 'Critical' &&
                          e.request.status !== 'Collection Completed' &&
                          e.request.status !== 'Declined',
                      ).length
                    }{' '}
                    high-perishability food request(s) have tight safe-consumption windows.
                  </span>
                </div>
              </div>
              <button
                className="btn btn-primary btn-small"
                onClick={() => {
                  setReqUrgencyFilter('Critical')
                  setReqStatusFilter('All')
                  onTabChange('requests')
                }}
              >
                Review Critical Requests
              </button>
            </div>
          )}

          <div className="cc-overview-grid">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Rescue Pipeline Stages</h3>
                  <span className="panel-subtitle">Live counts from intake to community distribution</span>
                </div>
                <button onClick={() => onTabChange('collections')}>Open tracking</button>
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={pipelineChartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="stage" fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#176b4d" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Automatic Urgency Breakdown</h3>
                  <span className="panel-subtitle">Calculated from deadline, prep age, storage & ETA</span>
                </div>
                <button onClick={() => onTabChange('requests')}>Inspect queue</button>
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={urgencyChartData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={86}
                    paddingAngle={3}
                    label
                  >
                    {urgencyChartData.map(entry => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Priority Queue Preview + NGO Partner Requests */}
          <div className="cc-overview-bottom">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Priority Food Requests Queue</h3>
                  <span className="panel-subtitle">Sorted automatically by urgency score</span>
                </div>
                <button onClick={() => onTabChange('requests')}>View all requests</button>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Urgency</th>
                      <th>Establishment & Food</th>
                      <th>Quantity</th>
                      <th>Deadline</th>
                      <th>Status</th>
                      <th>Quick Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enrichedRequests.slice(0, 5).map(({ request, urgency }) => (
                      <tr key={request.id} className={urgency.level === 'Critical' ? 'cc-row-critical' : ''}>
                        <td>
                          <span className={`cc-urgency-pill ${urgency.level.toLowerCase()}`}>{urgency.level}</span>
                        </td>
                        <td>
                          <strong>{request.establishmentName}</strong>
                          <div className="cc-subtext">{request.foodName}</div>
                        </td>
                        <td>
                          {request.availableQuantity} {request.quantityUnit}
                          <div className="cc-subtext">{request.quantityKg} kg</div>
                        </td>
                        <td>
                          {urgency.minutesRemaining > 0
                            ? `${formatMinutesCompact(urgency.minutesRemaining)} left`
                            : 'Due now'}
                          <div className="cc-subtext">{request.storageConditions}</div>
                        </td>
                        <td>
                          <span className={`cc-status-pill ${request.status.toLowerCase().replace(/\s+/g, '-')}`}>
                            {request.status}
                          </span>
                        </td>
                        <td>
                          <div className="cc-inline-actions">
                            {request.status === 'Pending' && (
                              <button
                                className="btn btn-primary btn-small"
                                onClick={() => {
                                  acceptFoodRequest(request.id)
                                  notify(`Accepted request from ${request.establishmentName}`)
                                }}
                              >
                                Accept
                              </button>
                            )}
                            {request.status !== 'Declined' &&
                              request.status !== 'Collection Completed' &&
                              request.status !== 'Food Collected' && (
                                <button
                                  className="btn btn-outline btn-small"
                                  onClick={() => setAssignTarget({ kind: 'request', request })}
                                >
                                  {request.assignedVolunteerId ? 'Reassign' : 'Assign'}
                                </button>
                              )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Recent Alerts & NGO Requests</h3>
                  <span className="panel-subtitle">Real-time control centre activity</span>
                </div>
                <button onClick={() => onTabChange('notifications')}>All alerts</button>
              </div>
              <div className="cc-feed-list">
                {state.notifications.slice(0, 4).map(n => (
                  <div
                    key={n.id}
                    className={`cc-feed-item ${n.severity} ${n.read ? '' : 'unread'}`}
                    onClick={() => {
                      markNotificationRead(n.id)
                      if (n.relatedTab) onTabChange(n.relatedTab as ControlCentreTab)
                    }}
                  >
                    <Bell size={15} />
                    <div>
                      <strong>{n.title}</strong>
                      <small>{n.message}</small>
                    </div>
                  </div>
                ))}
              </div>
              {state.ngoRequests.filter(r => r.status === 'Pending').length > 0 && (
                <div className="cc-ngo-mini">
                  <h4>Incoming NGO Partner Requests</h4>
                  {state.ngoRequests
                    .filter(r => r.status === 'Pending')
                    .map(nr => {
                      const req = state.requests.find(r => r.id === nr.requestId)
                      return (
                        <div className="cc-ngo-row" key={nr.id}>
                          <div>
                            <strong>{nr.ngoName}</strong>
                            <small>
                              {nr.requestedKg} kg · {req?.foodName || 'Food batch'} ({nr.beneficiaries} people)
                            </small>
                          </div>
                          <div className="cc-inline-actions">
                            <button
                              className="btn btn-primary btn-small"
                              onClick={() => {
                                respondNgoRequest(nr.id, 'Approved')
                                notify(`Approved ${nr.ngoName} request`)
                              }}
                            >
                              Approve
                            </button>
                            <button
                              className="btn btn-outline btn-small"
                              onClick={() => {
                                respondNgoRequest(nr.id, 'Declined')
                                notify(`Declined ${nr.ngoName} request`)
                              }}
                            >
                              Decline
                            </button>
                          </div>
                        </div>
                      )
                    })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: LIVE FOOD REQUEST MONITORING & AUTOMATIC URGENCY DETECTION */}
      {activeTab === 'requests' && (
        <div className="panel">
          <div className="cc-section-header">
            <div>
              <h3>1 & 2. Live Food Request Monitoring & Automatic Urgency Detection</h3>
              <span className="panel-subtitle">
                Requests auto-prioritized by safe consumption deadline, preparation time, storage conditions & collection time
              </span>
            </div>
            <button className="btn btn-primary btn-small" onClick={() => setQuickRequestModal(true)}>
              <Plus size={15} /> New Food Request
            </button>
          </div>

          <div className="cc-toolbar">
            <label className="search-box">
              <Search size={16} />
              <input
                value={reqSearch}
                onChange={e => setReqSearch(e.target.value)}
                placeholder="Search establishment, food name, or pickup location"
              />
            </label>
            <select value={reqUrgencyFilter} onChange={e => setReqUrgencyFilter(e.target.value as 'All' | UrgencyLevel)}>
              <option value="All">All Urgency Levels</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Normal">Normal</option>
            </select>
            <select value={reqStatusFilter} onChange={e => setReqStatusFilter(e.target.value)}>
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Accepted">Accepted</option>
              <option value="Assigned">Assigned</option>
              <option value="Volunteer On The Way">Volunteer On The Way</option>
              <option value="Food Collected">Food Collected</option>
              <option value="Collection Completed">Collection Completed</option>
              <option value="Declined">Declined</option>
            </select>
            <select value={reqEstFilter} onChange={e => setReqEstFilter(e.target.value)}>
              <option value="All">All Establishments</option>
              <option value="Restaurant">Restaurant</option>
              <option value="Hotel">Hotel</option>
              <option value="Bakery">Bakery</option>
              <option value="Marriage Hall">Marriage Hall</option>
              <option value="Supermarket">Supermarket</option>
              <option value="Catering / Event">Catering / Event</option>
            </select>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Urgency</th>
                  <th>Establishment</th>
                  <th>Food & Category</th>
                  <th>Quantity</th>
                  <th>Pickup Location</th>
                  <th>Request & Prep Time</th>
                  <th>Safe Deadline</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="cc-empty-cell">
                      No food requests match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map(({ request, urgency, volunteer }) => (
                    <tr
                      key={request.id}
                      className={
                        urgency.level === 'Critical'
                          ? 'cc-row-critical'
                          : urgency.level === 'High'
                            ? 'cc-row-high'
                            : ''
                      }
                    >
                      <td>
                        <span className={`cc-urgency-pill ${urgency.level.toLowerCase()}`}>
                          {urgency.level === 'Critical' && <AlertTriangle size={12} />}
                          {urgency.level}
                        </span>
                        <div className="cc-subtext">Score {urgency.score}/100</div>
                      </td>
                      <td>
                        <strong>{request.establishmentName}</strong>
                        <div className="cc-subtext">{request.establishmentType}</div>
                      </td>
                      <td>
                        <strong>{request.foodName}</strong>
                        <div className="cc-subtext">
                          {request.foodCategory} · {request.foodType}
                        </div>
                        <div className="cc-subtext">
                          <ThermometerSnowflake size={11} /> {request.storageConditions}
                        </div>
                      </td>
                      <td>
                        <strong>
                          {request.availableQuantity} {request.quantityUnit}
                        </strong>
                        <div className="cc-subtext">
                          {request.quantityKg} kg · ~{request.servings} servings
                        </div>
                      </td>
                      <td>
                        <div>{request.pickupLocation}</div>
                        <div className="cc-subtext">
                          {request.city} · ~{request.estimatedCollectionMinutes}m pickup
                        </div>
                      </td>
                      <td>
                        <div>Req: {formatDateTimeShort(request.requestTime)}</div>
                        <div className="cc-subtext">Prep: {formatDateTimeShort(request.preparationTime)}</div>
                      </td>
                      <td>
                        <strong>{formatDateTimeShort(request.safeConsumptionDeadline)}</strong>
                        <div className={`cc-subtext ${urgency.minutesRemaining <= 150 ? 'cc-danger-text' : ''}`}>
                          {urgency.minutesRemaining > 0
                            ? `${formatMinutesCompact(urgency.minutesRemaining)} left`
                            : 'Window critical'}
                        </div>
                      </td>
                      <td>
                        <span className={`cc-status-pill ${request.status.toLowerCase().replace(/\s+/g, '-')}`}>
                          {request.status}
                        </span>
                        {volunteer && <div className="cc-subtext">Vol: {volunteer.name}</div>}
                      </td>
                      <td>
                        <div className="cc-action-col">
                          {request.status === 'Pending' && (
                            <div className="cc-inline-actions">
                              <button
                                className="btn btn-primary btn-small"
                                onClick={() => {
                                  acceptFoodRequest(request.id)
                                  notify(`Accepted ${request.foodName} from ${request.establishmentName}`)
                                }}
                              >
                                <Check size={13} /> Accept
                              </button>
                              <button
                                className="btn btn-outline btn-small"
                                onClick={() => {
                                  declineFoodRequest(request.id)
                                  notify(`Declined request from ${request.establishmentName}`)
                                }}
                              >
                                Decline
                              </button>
                            </div>
                          )}
                          {request.status !== 'Declined' &&
                            request.status !== 'Food Collected' &&
                            request.status !== 'Collection Completed' && (
                              <button
                                className="btn btn-outline btn-small"
                                onClick={() => setAssignTarget({ kind: 'request', request })}
                              >
                                <UserPlus size={13} /> {request.assignedVolunteerId ? 'Reassign Volunteer' : 'Assign Volunteer'}
                              </button>
                            )}
                          <button className="text-button" onClick={() => jumpToMap(request.id)}>
                            <MapPin size={12} /> Locate on Map
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: VOLUNTEER MANAGEMENT */}
      {activeTab === 'volunteers' && (
        <div className="panel">
          <div className="cc-section-header">
            <div>
              <h3>3. Volunteer Management & Dispatch</h3>
              <span className="panel-subtitle">
                Monitor availability, assign or reassign active tasks, and inspect volunteer performance
              </span>
            </div>
          </div>

          <div className="cc-vol-summary">
            <button
              className={volFilter === 'All' ? 'cc-vol-pill active' : 'cc-vol-pill'}
              onClick={() => setVolFilter('All')}
            >
              All Volunteers <b>{state.volunteers.length}</b>
            </button>
            <button
              className={volFilter === 'Available' ? 'cc-vol-pill active' : 'cc-vol-pill'}
              onClick={() => setVolFilter('Available')}
            >
              Available <b>{volunteerMetrics.available}</b>
            </button>
            <button
              className={volFilter === 'Assigned' ? 'cc-vol-pill active' : 'cc-vol-pill'}
              onClick={() => setVolFilter('Assigned')}
            >
              Assigned <b>{volunteerMetrics.assigned}</b>
            </button>
            <button
              className={volFilter === 'Busy' ? 'cc-vol-pill active' : 'cc-vol-pill'}
              onClick={() => setVolFilter('Busy')}
            >
              Busy <b>{volunteerMetrics.busy}</b>
            </button>
            <button
              className={volFilter === 'Completed' ? 'cc-vol-pill active' : 'cc-vol-pill'}
              onClick={() => setVolFilter('Completed')}
            >
              Completed Assignments <b>{volunteerMetrics.completed}</b>
            </button>
          </div>

          <div className="cc-vol-grid">
            {filteredVolunteers.map(vol => {
              const assignableRequest = state.requests.find(
                r => r.status === 'Accepted' || r.status === 'Pending',
              )
              return (
                <article className="cc-vol-card" key={vol.id}>
                  <div className="cc-vol-top">
                    <div className="cc-vol-avatar">
                      {vol.name
                        .split(' ')
                        .map(w => w[0])
                        .join('')
                        .slice(0, 2)}
                    </div>
                    <div>
                      <h4>{vol.name}</h4>
                      <small>
                        {vol.vehicle} · Max {vol.capacityKg} kg · ★ {vol.rating.toFixed(1)}
                      </small>
                    </div>
                    <span className={`cc-vol-status ${vol.status.toLowerCase()}`}>{vol.status}</span>
                  </div>

                  <div className="cc-vol-stats">
                    <div>
                      <strong>{vol.activeTaskCount}</strong>
                      <span>Active Tasks</span>
                    </div>
                    <div>
                      <strong>{vol.completedAssignments}</strong>
                      <span>Completed</span>
                    </div>
                    <div>
                      <strong>{vol.totalKgRescued} kg</strong>
                      <span>Rescued</span>
                    </div>
                  </div>

                  <div className="cc-vol-task-box">
                    <span>Assigned Task Monitor</span>
                    <p>{vol.currentTaskSummary || 'Standing by — ready for immediate dispatch.'}</p>
                  </div>

                  <div className="cc-vol-actions">
                    <button
                      className="btn btn-outline btn-small"
                      onClick={() => setSelectedVolunteer(vol)}
                    >
                      <Eye size={13} /> View Details
                    </button>
                    {assignableRequest && (
                      <button
                        className="btn btn-primary btn-small"
                        onClick={() => {
                          assignVolunteerToRequest(assignableRequest.id, vol.id)
                          notify(`Assigned ${vol.name} to ${assignableRequest.foodName}`)
                        }}
                      >
                        <UserCheck size={13} /> Assign to {assignableRequest.establishmentName.split(' ')[0]}
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      )}

      {/* TAB: COLLECTION TRACKING */}
      {activeTab === 'collections' && (
        <div className="panel">
          <div className="cc-section-header">
            <div>
              <h3>4. Live Collection Tracking</h3>
              <span className="panel-subtitle">
                Track every pickup in real time. Marking "Food Collected" automatically logs the batch into Central Food Inventory.
              </span>
            </div>
          </div>

          <div className="cc-vol-summary">
            <button
              className={colStatusFilter === 'All' ? 'cc-vol-pill active' : 'cc-vol-pill'}
              onClick={() => setColStatusFilter('All')}
            >
              All <b>{state.collections.length}</b>
            </button>
            {COLLECTION_STATUSES.map(st => (
              <button
                key={st}
                className={colStatusFilter === st ? 'cc-vol-pill active' : 'cc-vol-pill'}
                onClick={() => setColStatusFilter(st)}
              >
                {st} <b>{state.collections.filter(c => c.collectionStatus === st).length}</b>
              </button>
            ))}
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Food Request</th>
                  <th>Donor Location</th>
                  <th>Assigned Volunteer</th>
                  <th>Assignment Time</th>
                  <th>Collection Status</th>
                  <th>Inventory Sync</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCollections.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="cc-empty-cell">
                      No collection records match this status filter.
                    </td>
                  </tr>
                ) : (
                  filteredCollections.map(col => {
                    const req = state.requests.find(r => r.id === col.requestId)
                    const nextAction = NEXT_COLLECTION_ACTION[col.collectionStatus]
                    return (
                      <tr key={col.id}>
                        <td>
                          <strong>{col.foodName}</strong>
                          <div className="cc-subtext">
                            {col.establishmentName} · {col.quantityLabel}
                          </div>
                        </td>
                        <td>{col.donorLocation}</td>
                        <td>
                          {col.assignedVolunteerName ? (
                            <strong>{col.assignedVolunteerName}</strong>
                          ) : (
                            <span className="cc-danger-text">Unassigned</span>
                          )}
                        </td>
                        <td>{col.assignmentTime ? formatDateTimeShort(col.assignmentTime) : '—'}</td>
                        <td>
                          <select
                            className="cc-inline-select"
                            value={col.collectionStatus}
                            onChange={e => {
                              const next = e.target.value as CollectionStatus
                              if (next !== 'Pending' && !col.assignedVolunteerId) {
                                notify('Assign a volunteer first before advancing collection status')
                                return
                              }
                              updateCollectionStatus(col.id, next)
                              notify(`Collection status updated to ${next}`)
                            }}
                          >
                            {COLLECTION_STATUSES.map(s => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          {col.addedToInventory ? (
                            <span className="cc-status-pill collection-completed">In Inventory</span>
                          ) : (
                            <span className="cc-subtext">Pending pickup</span>
                          )}
                        </td>
                        <td>
                          <div className="cc-inline-actions">
                            {req && col.collectionStatus !== 'Collection Completed' && (
                              <button
                                className="btn btn-outline btn-small"
                                onClick={() => setAssignTarget({ kind: 'request', request: req })}
                              >
                                {col.assignedVolunteerId ? 'Reassign' : 'Assign'}
                              </button>
                            )}
                            {nextAction && col.assignedVolunteerId && (
                              <button
                                className="btn btn-primary btn-small"
                                onClick={() => {
                                  updateCollectionStatus(col.id, nextAction.next)
                                  notify(
                                    nextAction.next === 'Food Collected'
                                      ? `${col.foodName} collected & auto-added to Central Inventory!`
                                      : `Collection updated: ${nextAction.next}`,
                                  )
                                }}
                              >
                                {nextAction.label}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: CENTRAL FOOD INVENTORY */}
      {activeTab === 'inventory' && (
        <div className="panel">
          <div className="cc-section-header">
            <div>
              <h3>5. Central Food Inventory</h3>
              <span className="panel-subtitle">
                Automatically populated upon food collection. Tracks collected, distributed, and remaining quantities.
              </span>
            </div>
          </div>

          <div className="cc-vol-summary">
            {(
              [
                ['All', `All Batches (${state.inventory.length})`],
                ['Awaiting', `Awaiting Distribution (${state.inventory.filter(i => i.remainingQuantityKg > 0).length})`],
                ['Expiring', 'Approaching Deadline'],
                ['Distributed', 'Fully Distributed'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                className={invFilter === key ? 'cc-vol-pill active' : 'cc-vol-pill'}
                onClick={() => setInvFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Food Name</th>
                  <th>Qty Collected</th>
                  <th>Collection Time</th>
                  <th>Safe Consumption Deadline</th>
                  <th>Storage Conditions</th>
                  <th>Available (kg)</th>
                  <th>Distributed (kg)</th>
                  <th>Remaining (kg)</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredInventory.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="cc-empty-cell">
                      No inventory batches match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredInventory.map(item => {
                    const minsLeft = Math.round(
                      (new Date(item.safeConsumptionDeadline).getTime() - Date.now()) / 60_000,
                    )
                    const expiringSoon = item.remainingQuantityKg > 0 && minsLeft <= 150
                    const unallocated = getUnallocatedKg(item)
                    return (
                      <tr key={item.id} className={expiringSoon ? 'cc-row-high' : ''}>
                        <td>
                          <strong>{item.foodName}</strong>
                          <div className="cc-subtext">
                            {item.establishmentName} · {item.foodCategory}
                          </div>
                        </td>
                        <td>
                          <strong>{item.quantityCollectedKg} kg</strong>
                          <div className="cc-subtext">{item.quantityLabel}</div>
                        </td>
                        <td>{formatDateTimeShort(item.collectionTime)}</td>
                        <td>
                          <strong>{formatDateTimeShort(item.safeConsumptionDeadline)}</strong>
                          <div className={`cc-subtext ${expiringSoon ? 'cc-danger-text' : ''}`}>
                            {minsLeft > 0 ? `${formatMinutesCompact(minsLeft)} left` : 'Due immediately'}
                          </div>
                        </td>
                        <td>{item.storageConditions}</td>
                        <td>{item.availableQuantityKg} kg</td>
                        <td>{item.distributedQuantityKg} kg</td>
                        <td>
                          <strong className={item.remainingQuantityKg > 0 ? 'cc-green-text' : ''}>
                            {item.remainingQuantityKg} kg
                          </strong>
                          {unallocated < item.remainingQuantityKg && (
                            <div className="cc-subtext">{unallocated} kg unallocated</div>
                          )}
                        </td>
                        <td>
                          {unallocated > 0 ? (
                            <button
                              className="btn btn-primary btn-small"
                              onClick={() => setAllocateTarget(item)}
                            >
                              <Send size={13} /> Allocate
                            </button>
                          ) : item.remainingQuantityKg > 0 ? (
                            <span className="cc-status-pill volunteer-on-the-way">In Dispatch</span>
                          ) : (
                            <span className="cc-status-pill collection-completed">Completed</span>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: DISTRIBUTION MONITORING */}
      {activeTab === 'distribution' && (
        <div className="cc-distribution-stack">
          <div className="panel">
            <div className="cc-section-header">
              <div>
                <h3>Food Awaiting Distribution (Central Store)</h3>
                <span className="panel-subtitle">
                  Allocate remaining central inventory to distribution centres & assign delivery volunteers
                </span>
              </div>
            </div>
            <div className="cc-awaiting-grid">
              {state.inventory.filter(i => getUnallocatedKg(i) > 0).length === 0 ? (
                <p className="cc-muted-note">All current central inventory batches are allocated or distributed.</p>
              ) : (
                state.inventory
                  .filter(i => getUnallocatedKg(i) > 0)
                  .map(item => {
                    const unallocated = getUnallocatedKg(item)
                    return (
                      <div className="cc-awaiting-card" key={item.id}>
                        <div>
                          <strong>{item.foodName}</strong>
                          <div className="cc-subtext">
                            {unallocated} kg unallocated · {item.storageConditions}
                          </div>
                          <div className="cc-subtext">
                            Deadline: {formatDateTimeShort(item.safeConsumptionDeadline)}
                          </div>
                        </div>
                        <button
                          className="btn btn-primary btn-small"
                          onClick={() => setAllocateTarget(item)}
                        >
                          Allocate Now
                        </button>
                      </div>
                    )
                  })
              )}
            </div>
          </div>

          <div className="panel">
            <div className="cc-section-header">
              <div>
                <h3>6. Distribution Monitoring</h3>
                <span className="panel-subtitle">
                  Track delivery location, assigned distribution volunteer, quantity allocated, status, and beneficiaries served
                </span>
              </div>
            </div>

            <div className="cc-vol-summary">
              {(['All', 'Awaiting Distribution', 'Volunteer Assigned', 'In Transit', 'Distributed'] as const).map(st => (
                <button
                  key={st}
                  className={distFilter === st ? 'cc-vol-pill active' : 'cc-vol-pill'}
                  onClick={() => setDistFilter(st)}
                >
                  {st}{' '}
                  <b>
                    {st === 'All'
                      ? state.distributions.length
                      : state.distributions.filter(d => d.distributionStatus === st).length}
                  </b>
                </button>
              ))}
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Food Batch</th>
                    <th>Distribution Location</th>
                    <th>Assigned Distribution Volunteer</th>
                    <th>Quantity Allocated</th>
                    <th>Distribution Status</th>
                    <th>Beneficiaries Served</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDistributions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="cc-empty-cell">
                        No distributions match this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredDistributions.map(dist => (
                      <tr key={dist.id}>
                        <td>
                          <strong>{dist.foodName}</strong>
                          <div className="cc-subtext">Allocated {formatDateTimeShort(dist.allocatedAt)}</div>
                        </td>
                        <td>{dist.distributionLocation}</td>
                        <td>
                          {dist.assignedVolunteerName ? (
                            <strong>{dist.assignedVolunteerName}</strong>
                          ) : (
                            <span className="cc-danger-text">Needs Volunteer</span>
                          )}
                        </td>
                        <td>
                          <strong>{dist.quantityAllocatedKg} kg</strong>
                        </td>
                        <td>
                          <span
                            className={`cc-status-pill ${dist.distributionStatus.toLowerCase().replace(/\s+/g, '-')}`}
                          >
                            {dist.distributionStatus}
                          </span>
                        </td>
                        <td>
                          <strong>{dist.beneficiariesServed}</strong> people
                        </td>
                        <td>
                          <div className="cc-inline-actions">
                            {dist.distributionStatus !== 'Distributed' && (
                              <button
                                className="btn btn-outline btn-small"
                                onClick={() =>
                                  setAssignTarget({
                                    kind: 'distribution',
                                    distributionId: dist.id,
                                    title: `${dist.foodName} → ${dist.distributionLocation}`,
                                    lat: dist.latitude,
                                    lng: dist.longitude,
                                    currentVolId: dist.assignedVolunteerId,
                                  })
                                }
                              >
                                {dist.assignedVolunteerId ? 'Reassign' : 'Assign Volunteer'}
                              </button>
                            )}
                            {dist.distributionStatus === 'Volunteer Assigned' && (
                              <button
                                className="btn btn-outline btn-small"
                                onClick={() => {
                                  updateDistributionStatus(dist.id, 'In Transit')
                                  notify(`${dist.foodName} marked In Transit to ${dist.distributionLocation}`)
                                }}
                              >
                                Mark In Transit
                              </button>
                            )}
                            {dist.distributionStatus !== 'Distributed' && (
                              <button
                                className="btn btn-primary btn-small"
                                onClick={() =>
                                  setCompleteDistModal({
                                    id: dist.id,
                                    foodName: dist.foodName,
                                    location: dist.distributionLocation,
                                    beneficiaries: dist.beneficiariesServed,
                                  })
                                }
                              >
                                Complete Distribution
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: LOCATION-BASED MAP */}
      {activeTab === 'map' && (
        <ControlCentreMap
          state={state}
          focusedRequestId={focusedMapRequestId}
          onAssignVolunteer={assignVolunteerToRequest}
          notify={notify}
        />
      )}

      {/* TAB: NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <div className="panel">
          <div className="cc-section-header">
            <div>
              <h3>9. Central Rescue Notifications & Deadline Alerts</h3>
              <span className="panel-subtitle">
                Live alerts for incoming requests, urgent collections, volunteer assignments, completed pickups, approaching deadlines & pending distributions
              </span>
            </div>
            <button
              className="btn btn-outline btn-small"
              onClick={() => {
                markNotificationRead()
                notify('All Control Centre notifications marked as read')
              }}
            >
              <CheckCheck size={14} /> Mark All Read
            </button>
          </div>

          <div className="cc-vol-summary">
            <button
              className={notifFilter === 'All' ? 'cc-vol-pill active' : 'cc-vol-pill'}
              onClick={() => setNotifFilter('All')}
            >
              All <b>{state.notifications.length}</b>
            </button>
            <button
              className={notifFilter === 'Unread' ? 'cc-vol-pill active' : 'cc-vol-pill'}
              onClick={() => setNotifFilter('Unread')}
            >
              Unread <b>{unreadCount}</b>
            </button>
            {(Object.keys(NOTIFICATION_CATEGORY_LABEL) as NotificationCategory[]).map(cat => (
              <button
                key={cat}
                className={notifFilter === cat ? 'cc-vol-pill active' : 'cc-vol-pill'}
                onClick={() => setNotifFilter(cat)}
              >
                {NOTIFICATION_CATEGORY_LABEL[cat]}
              </button>
            ))}
          </div>

          <div className="cc-notif-list">
            {filteredNotifications.map(n => (
              <div
                key={n.id}
                className={`cc-notif-row ${n.severity} ${n.read ? '' : 'unread'}`}
              >
                <div className="cc-notif-icon">
                  <Bell size={16} />
                </div>
                <div className="cc-notif-body">
                  <div className="cc-notif-meta">
                    <span className="cc-notif-cat">{NOTIFICATION_CATEGORY_LABEL[n.category]}</span>
                    <small>{formatDateTimeShort(n.createdAt)}</small>
                  </div>
                  <strong>{n.title}</strong>
                  <p>{n.message}</p>
                </div>
                <div className="cc-notif-actions">
                  {n.relatedTab && (
                    <button
                      className="btn btn-outline btn-small"
                      onClick={() => {
                        markNotificationRead(n.id)
                        onTabChange(n.relatedTab as ControlCentreTab)
                      }}
                    >
                      Open
                    </button>
                  )}
                  {!n.read && (
                    <button
                      className="text-button"
                      onClick={() => markNotificationRead(n.id)}
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: Assign / Reassign Volunteer */}
      {assignTarget && (
        <div className="modal-backdrop" onMouseDown={() => setAssignTarget(null)}>
          <div className="modal" onMouseDown={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <span>VOLUNTEER DISPATCH</span>
                <h2>
                  {assignTarget.kind === 'request'
                    ? `Assign Volunteer — ${assignTarget.request.establishmentName}`
                    : `Assign Distribution Volunteer`}
                </h2>
              </div>
              <button onClick={() => setAssignTarget(null)}>
                <X size={18} />
              </button>
            </div>
            <p className="cc-muted-note" style={{ marginTop: 0 }}>
              {assignTarget.kind === 'request'
                ? `${assignTarget.request.foodName} (${assignTarget.request.quantityKg} kg) · ${assignTarget.request.pickupLocation}`
                : assignTarget.title}
            </p>
            <div className="cc-assign-list">
              {[...state.volunteers]
                .sort((a, b) => {
                  if (a.status === 'Available' && b.status !== 'Available') return -1
                  if (a.status !== 'Available' && b.status === 'Available') return 1
                  const lat = assignTarget.kind === 'request' ? assignTarget.request.latitude : assignTarget.lat
                  const lng = assignTarget.kind === 'request' ? assignTarget.request.longitude : assignTarget.lng
                  return haversineKm(lat, lng, a.latitude, a.longitude) - haversineKm(lat, lng, b.latitude, b.longitude)
                })
                .map(vol => {
                  const lat = assignTarget.kind === 'request' ? assignTarget.request.latitude : assignTarget.lat
                  const lng = assignTarget.kind === 'request' ? assignTarget.request.longitude : assignTarget.lng
                  const distKm = haversineKm(lat, lng, vol.latitude, vol.longitude)
                  const isCurrent =
                    assignTarget.kind === 'request'
                      ? assignTarget.request.assignedVolunteerId === vol.id
                      : assignTarget.currentVolId === vol.id
                  return (
                    <div className="cc-assign-item" key={vol.id}>
                      <div>
                        <strong>
                          {vol.name} <span className={`cc-vol-status ${vol.status.toLowerCase()}`}>{vol.status}</span>
                        </strong>
                        <small>
                          {vol.vehicle} (cap {vol.capacityKg} kg) · {distKm} km away · {vol.completedAssignments} completed
                        </small>
                      </div>
                      <button
                        className="btn btn-primary btn-small"
                        disabled={isCurrent}
                        onClick={() => {
                          if (assignTarget.kind === 'request') {
                            assignVolunteerToRequest(assignTarget.request.id, vol.id)
                            notify(`Assigned ${vol.name} to collect ${assignTarget.request.foodName}`)
                          } else {
                            assignDistributionVolunteer(assignTarget.distributionId, vol.id)
                            notify(`Assigned ${vol.name} for distribution delivery`)
                          }
                          setAssignTarget(null)
                        }}
                      >
                        {isCurrent ? 'Currently Assigned' : 'Assign'}
                      </button>
                    </div>
                  )
                })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Volunteer Details */}
      {selectedVolunteer && (
        <div className="modal-backdrop" onMouseDown={() => setSelectedVolunteer(null)}>
          <div className="modal" onMouseDown={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <span>VOLUNTEER PROFILE</span>
                <h2>{selectedVolunteer.name}</h2>
              </div>
              <button onClick={() => setSelectedVolunteer(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="cc-detail-grid">
              <div>
                <span>Status</span>
                <strong>{selectedVolunteer.status}</strong>
              </div>
              <div>
                <span>Phone</span>
                <strong>{selectedVolunteer.phone}</strong>
              </div>
              <div>
                <span>Vehicle & Capacity</span>
                <strong>
                  {selectedVolunteer.vehicle} ({selectedVolunteer.capacityKg} kg)
                </strong>
              </div>
              <div>
                <span>Completed Assignments</span>
                <strong>{selectedVolunteer.completedAssignments}</strong>
              </div>
              <div>
                <span>Total Food Rescued</span>
                <strong>{selectedVolunteer.totalKgRescued} kg</strong>
              </div>
              <div>
                <span>Partner Rating</span>
                <strong>★ {selectedVolunteer.rating.toFixed(1)}</strong>
              </div>
            </div>
            <div className="cc-vol-task-box" style={{ marginTop: 14 }}>
              <span>Current Assigned Task</span>
              <p>{selectedVolunteer.currentTaskSummary || 'No active task assigned.'}</p>
            </div>
            <div style={{ marginTop: 16 }}>
              <h4 style={{ margin: '0 0 8px', fontSize: 13 }}>Collection History for {selectedVolunteer.name}</h4>
              {state.collections.filter(c => c.assignedVolunteerId === selectedVolunteer.id).length === 0 ? (
                <p className="cc-muted-note">No collection tasks recorded in current cycle.</p>
              ) : (
                <div className="cc-mini-list">
                  {state.collections
                    .filter(c => c.assignedVolunteerId === selectedVolunteer.id)
                    .map(c => (
                      <div className="cc-mini-row" key={c.id}>
                        <div>
                          <strong>{c.foodName}</strong>
                          <small>
                            {c.establishmentName} · {c.quantityLabel}
                          </small>
                        </div>
                        <span className={`cc-status-pill ${c.collectionStatus.toLowerCase().replace(/\s+/g, '-')}`}>
                          {c.collectionStatus}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Allocate Distribution */}
      {allocateTarget && (
        <AllocateDistributionModal
          item={allocateTarget}
          maxKg={getUnallocatedKg(allocateTarget)}
          centres={state.distributionCentres}
          volunteers={state.volunteers}
          close={() => setAllocateTarget(null)}
          onSubmit={(centreId, volunteerId, qtyKg, beneficiaries) => {
            allocateDistribution({
              inventoryItemId: allocateTarget.id,
              distributionCentreId: centreId,
              volunteerId: volunteerId || undefined,
              quantityAllocatedKg: qtyKg,
              beneficiariesServed: beneficiaries,
            })
            notify(`Allocated ${qtyKg} kg of ${allocateTarget.foodName} for distribution`)
            setAllocateTarget(null)
            onTabChange('distribution')
          }}
        />
      )}

      {/* MODAL: Complete Distribution */}
      {completeDistModal && (
        <CompleteDistributionModal
          info={completeDistModal}
          close={() => setCompleteDistModal(null)}
          onConfirm={beneficiaries => {
            updateDistributionStatus(completeDistModal.id, 'Distributed', beneficiaries)
            notify(
              `Distribution completed! ${completeDistModal.foodName} served ${beneficiaries} beneficiaries. Inventory & impact updated.`,
            )
            setCompleteDistModal(null)
          }}
        />
      )}

      {/* MODAL: Quick Log Incoming Food Request (for fast testing / admin intake) */}
      {quickRequestModal && (
        <QuickIncomingRequestModal
          close={() => setQuickRequestModal(false)}
          onCreate={async input => {
            await submitFoodRequest(input)
            notify(`Live food request logged from ${input.establishmentName}! Urgency auto-evaluated.`)
            setQuickRequestModal(false)
            onTabChange('requests')
          }}
        />
      )}
    </div>
  )
}

function AllocateDistributionModal({
  item,
  maxKg,
  centres,
  volunteers,
  close,
  onSubmit,
}: {
  item: InventoryItem
  maxKg: number
  centres: { id: string; name: string; type: string; address: string }[]
  volunteers: Volunteer[]
  close: () => void
  onSubmit: (centreId: string, volunteerId: string, qtyKg: number, beneficiaries: number) => void
}) {
  const [centreId, setCentreId] = useState(centres[0]?.id || '')
  const [volunteerId, setVolunteerId] = useState(() => volunteers.find(v => v.status === 'Available')?.id || '')
  const [qtyKg, setQtyKg] = useState(String(maxKg))
  const [beneficiaries, setBeneficiaries] = useState(String(Math.max(1, Math.round(maxKg / 0.3))))

  const numericQty = Number(qtyKg)
  const valid = Boolean(centreId && numericQty > 0 && numericQty <= maxKg && Number(beneficiaries) > 0)

  return (
    <div className="modal-backdrop" onMouseDown={close}>
      <div className="modal" onMouseDown={e => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span>DISTRIBUTION ALLOCATION</span>
            <h2>Allocate {item.foodName}</h2>
          </div>
          <button onClick={close}>
            <X size={18} />
          </button>
        </div>
        <form
          onSubmit={e => {
            e.preventDefault()
            if (!valid) return
            onSubmit(centreId, volunteerId, numericQty, Number(beneficiaries))
          }}
        >
          <label>
            Distribution Centre / NGO Hub
            <select value={centreId} onChange={e => setCentreId(e.target.value)}>
              {centres.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type}) — {c.address}
                </option>
              ))}
            </select>
          </label>
          <div className="form-grid">
            <label>
              Quantity to allocate (kg, max {maxKg} kg)
              <input
                type="number"
                step="0.1"
                min="0.5"
                max={maxKg}
                required
                value={qtyKg}
                onChange={e => {
                  setQtyKg(e.target.value)
                  const val = Number(e.target.value)
                  if (val > 0) setBeneficiaries(String(Math.max(1, Math.round(val / 0.3))))
                }}
              />
            </label>
            <label>
              Expected beneficiaries served
              <input
                type="number"
                min="1"
                required
                value={beneficiaries}
                onChange={e => setBeneficiaries(e.target.value)}
              />
            </label>
          </div>
          <label>
            Assign Distribution Volunteer
            <select value={volunteerId} onChange={e => setVolunteerId(e.target.value)}>
              <option value="">Assign later (Awaiting Distribution)</option>
              {volunteers.map(v => (
                <option key={v.id} value={v.id}>
                  {v.name} — {v.status} ({v.vehicle}, cap {v.capacityKg} kg)
                </option>
              ))}
            </select>
          </label>
          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={close}>
              Cancel
            </button>
            <button className="btn btn-primary" disabled={!valid}>
              Confirm Allocation
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function CompleteDistributionModal({
  info,
  close,
  onConfirm,
}: {
  info: { id: string; foodName: string; location: string; beneficiaries: number }
  close: () => void
  onConfirm: (beneficiaries: number) => void
}) {
  const [beneficiaries, setBeneficiaries] = useState(String(info.beneficiaries))
  return (
    <div className="modal-backdrop" onMouseDown={close}>
      <div className="modal" onMouseDown={e => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span>VERIFY DISTRIBUTION</span>
            <h2>Complete Food Distribution</h2>
          </div>
          <button onClick={close}>
            <X size={18} />
          </button>
        </div>
        <form
          onSubmit={e => {
            e.preventDefault()
            onConfirm(Math.max(1, Number(beneficiaries) || info.beneficiaries))
          }}
        >
          <p className="cc-muted-note" style={{ marginTop: 0 }}>
            Confirm final delivery of <b>{info.foodName}</b> at <b>{info.location}</b>. Remaining inventory and
            organization impact statistics will update automatically.
          </p>
          <label>
            Actual Beneficiaries Served
            <input
              type="number"
              min="1"
              required
              value={beneficiaries}
              onChange={e => setBeneficiaries(e.target.value)}
            />
          </label>
          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={close}>
              Cancel
            </button>
            <button className="btn btn-primary">Mark Distributed & Update Inventory</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function QuickIncomingRequestModal({
  close,
  onCreate,
}: {
  close: () => void
  onCreate: (input: {
    establishmentName: string
    establishmentType: EstablishmentType
    foodName: string
    foodCategory: string
    foodType: 'Vegetarian' | 'Non-Vegetarian' | 'Vegan'
    availableQuantity: number
    quantityUnit: 'kg' | 'servings' | 'packets'
    pickupLocation: string
    city: string
    latitude: number
    longitude: number
    preparationTime: string
    safeConsumptionDeadline: string
    storageConditions: string
  }) => Promise<void>
}) {
  const defaultDeadline = new Date(Date.now() + 2 * 3600_000).toISOString().slice(0, 16)
  const defaultPrep = new Date(Date.now() - 90 * 60_000).toISOString().slice(0, 16)
  const [establishmentName, setEstablishmentName] = useState('Annapoorna Grand Convention Hall')
  const [establishmentType, setEstablishmentType] = useState<EstablishmentType>('Marriage Hall')
  const [foodName, setFoodName] = useState('Wedding Feast Rice & Vegetable Sambar')
  const [foodCategory, setFoodCategory] = useState('Cooked meals')
  const [foodType, setFoodType] = useState<'Vegetarian' | 'Non-Vegetarian' | 'Vegan'>('Vegetarian')
  const [availableQuantity, setAvailableQuantity] = useState('35')
  const [quantityUnit, setQuantityUnit] = useState<'kg' | 'servings' | 'packets'>('kg')
  const [pickupLocation, setPickupLocation] = useState('45, Bull Temple Road, Basavanagudi')
  const [city, setCity] = useState('Bengaluru')
  const [storageConditions, setStorageConditions] = useState('Room temperature')
  const [preparationTime, setPreparationTime] = useState(defaultPrep)
  const [safeConsumptionDeadline, setSafeConsumptionDeadline] = useState(defaultDeadline)

  const valid = Boolean(establishmentName.trim() && foodName.trim() && Number(availableQuantity) > 0 && pickupLocation.trim())

  return (
    <div className="modal-backdrop" onMouseDown={close}>
      <div className="modal donation-modal" onMouseDown={e => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span>LIVE INTAKE</span>
            <h2>Log Incoming Establishment Request</h2>
          </div>
          <button onClick={close}>
            <X size={18} />
          </button>
        </div>
        <form
          onSubmit={async e => {
            e.preventDefault()
            if (!valid) return
            await onCreate({
              establishmentName,
              establishmentType,
              foodName,
              foodCategory,
              foodType,
              availableQuantity: Number(availableQuantity),
              quantityUnit,
              pickupLocation,
              city,
              latitude: 12.9429,
              longitude: 77.5681,
              preparationTime: new Date(preparationTime).toISOString(),
              safeConsumptionDeadline: new Date(safeConsumptionDeadline).toISOString(),
              storageConditions,
            })
          }}
        >
          <div className="form-grid">
            <label>
              Establishment Name
              <input required value={establishmentName} onChange={e => setEstablishmentName(e.target.value)} />
            </label>
            <label>
              Establishment Type
              <select
                value={establishmentType}
                onChange={e => setEstablishmentType(e.target.value as EstablishmentType)}
              >
                <option>Restaurant</option>
                <option>Hotel</option>
                <option>Bakery</option>
                <option>Marriage Hall</option>
                <option>Supermarket</option>
                <option>Catering / Event</option>
              </select>
            </label>
            <label>
              Food Name
              <input required value={foodName} onChange={e => setFoodName(e.target.value)} />
            </label>
            <label>
              Category
              <select value={foodCategory} onChange={e => setFoodCategory(e.target.value)}>
                <option>Cooked meals</option>
                <option>Bakery</option>
                <option>Fruits</option>
                <option>Vegetables</option>
                <option>Packaged food</option>
                <option>Dairy products</option>
                <option>Groceries</option>
              </select>
            </label>
            <label>
              Food Type
              <select value={foodType} onChange={e => setFoodType(e.target.value as 'Vegetarian' | 'Non-Vegetarian' | 'Vegan')}>
                <option>Vegetarian</option>
                <option>Non-Vegetarian</option>
                <option>Vegan</option>
              </select>
            </label>
            <label>
              Storage Conditions
              <select value={storageConditions} onChange={e => setStorageConditions(e.target.value)}>
                <option>Room temperature</option>
                <option>Hot food warmer</option>
                <option>Insulated transport</option>
                <option>Keep refrigerated</option>
                <option>Keep frozen</option>
              </select>
            </label>
            <label>
              Quantity
              <input type="number" min="1" required value={availableQuantity} onChange={e => setAvailableQuantity(e.target.value)} />
            </label>
            <label>
              Unit
              <select value={quantityUnit} onChange={e => setQuantityUnit(e.target.value as 'kg' | 'servings' | 'packets')}>
                <option>kg</option>
                <option>servings</option>
                <option>packets</option>
              </select>
            </label>
            <label>
              Preparation Time
              <input type="datetime-local" value={preparationTime} onChange={e => setPreparationTime(e.target.value)} />
            </label>
            <label>
              Safe Consumption Deadline
              <input
                type="datetime-local"
                required
                value={safeConsumptionDeadline}
                onChange={e => setSafeConsumptionDeadline(e.target.value)}
              />
            </label>
            <label>
              Pickup Location
              <input required value={pickupLocation} onChange={e => setPickupLocation(e.target.value)} />
            </label>
            <label>
              City
              <input required value={city} onChange={e => setCity(e.target.value)} />
            </label>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={close}>
              Cancel
            </button>
            <button className="btn btn-primary" disabled={!valid}>
              Submit Live Food Request
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
