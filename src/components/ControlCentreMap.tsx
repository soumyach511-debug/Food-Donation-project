import { useMemo, useState } from 'react'
import { Bike, Building2, Clock3, MapPin, Navigation, Route, Sparkles } from 'lucide-react'
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer } from 'react-leaflet'
import {
  assessUrgency,
  estimateCollectionMinutes,
  findNearestVolunteer,
  haversineKm,
} from '../lib/rescueEngine'
import type { DistributionCentre, FoodRequest, RescueState } from '../types'

interface ControlCentreMapProps {
  state: RescueState
  focusedRequestId?: string | null
  onAssignVolunteer: (requestId: string, volunteerId: string) => void
  notify: (msg: string) => void
}

export function ControlCentreMap({
  state,
  focusedRequestId,
  onAssignVolunteer,
  notify,
}: ControlCentreMapProps) {
  const [showDonors, setShowDonors] = useState(true)
  const [showPending, setShowPending] = useState(true)
  const [showVolunteers, setShowVolunteers] = useState(true)
  const [showCentres, setShowCentres] = useState(true)
  const [showRoutes, setShowRoutes] = useState(true)

  const activeRequests = useMemo(
    () => state.requests.filter(r => r.status !== 'Declined'),
    [state.requests],
  )

  const [selectedRequestId, setSelectedRequestId] = useState<string>(() => {
    if (focusedRequestId) return focusedRequestId
    return activeRequests[0]?.id || ''
  })

  const selectedRequest: FoodRequest | undefined = useMemo(() => {
    const targetId = focusedRequestId || selectedRequestId
    return activeRequests.find(r => r.id === targetId) || activeRequests[0]
  }, [activeRequests, focusedRequestId, selectedRequestId])

  const mapCenter: [number, number] = selectedRequest
    ? [selectedRequest.latitude, selectedRequest.longitude]
    : [12.9766, 77.6115]

  const nearestVolunteers = useMemo(() => {
    if (!selectedRequest) return []
    return state.volunteers
      .map(v => {
        const dist = haversineKm(selectedRequest.latitude, selectedRequest.longitude, v.latitude, v.longitude)
        return {
          volunteer: v,
          distanceKm: dist,
          etaMinutes: estimateCollectionMinutes(dist),
        }
      })
      .sort((a, b) => {
        if (a.volunteer.status === 'Available' && b.volunteer.status !== 'Available') return -1
        if (a.volunteer.status !== 'Available' && b.volunteer.status === 'Available') return 1
        return a.distanceKm - b.distanceKm
      })
  }, [selectedRequest, state.volunteers])

  const nearestCentres = useMemo(() => {
    if (!selectedRequest) return []
    return state.distributionCentres
      .map(c => {
        const dist = haversineKm(selectedRequest.latitude, selectedRequest.longitude, c.latitude, c.longitude)
        return { centre: c, distanceKm: dist, etaMinutes: estimateCollectionMinutes(dist) }
      })
      .sort((a, b) => a.distanceKm - b.distanceKm)
  }, [selectedRequest, state.distributionCentres])

  const nearbyPendingRequests = useMemo(() => {
    if (!selectedRequest) return []
    return activeRequests
      .filter(r => r.id !== selectedRequest.id && (r.status === 'Pending' || r.status === 'Accepted'))
      .map(r => ({
        request: r,
        distanceKm: haversineKm(selectedRequest.latitude, selectedRequest.longitude, r.latitude, r.longitude),
        urgency: assessUrgency(r),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 4)
  }, [activeRequests, selectedRequest])

  const suggestedRoute = useMemo(() => {
    if (!selectedRequest) return null
    const nearestVol = findNearestVolunteer(selectedRequest.latitude, selectedRequest.longitude, state.volunteers, true)
    const bestCentre: { centre: DistributionCentre; distanceKm: number; etaMinutes: number } | undefined = nearestCentres[0]
    if (!nearestVol || !bestCentre) return null
    const points: [number, number][] = [
      [nearestVol.volunteer.latitude, nearestVol.volunteer.longitude],
      [selectedRequest.latitude, selectedRequest.longitude],
      [bestCentre.centre.latitude, bestCentre.centre.longitude],
    ]
    return {
      volunteer: nearestVol.volunteer,
      pickupDistKm: nearestVol.distanceKm,
      centre: bestCentre.centre,
      dropDistKm: bestCentre.distanceKm,
      totalKm: Number((nearestVol.distanceKm + bestCentre.distanceKm).toFixed(2)),
      points,
    }
  }, [nearestCentres, selectedRequest, state.volunteers])

  return (
    <div className="cc-map-layout">
      <div className="cc-map-card panel">
        <div className="cc-map-toolbar">
          <div>
            <h3>Live Food Rescue & Routing Map</h3>
            <span className="panel-subtitle">
              OpenStreetMap view of donors, pending collections, volunteer assignments, and distribution centres
            </span>
          </div>
          <div className="cc-layer-toggles">
            <label className="cc-toggle">
              <input type="checkbox" checked={showDonors} onChange={e => setShowDonors(e.target.checked)} />
              <span className="cc-dot donor" /> Donors
            </label>
            <label className="cc-toggle">
              <input type="checkbox" checked={showPending} onChange={e => setShowPending(e.target.checked)} />
              <span className="cc-dot pending" /> Pending Pickups
            </label>
            <label className="cc-toggle">
              <input type="checkbox" checked={showVolunteers} onChange={e => setShowVolunteers(e.target.checked)} />
              <span className="cc-dot volunteer" /> Volunteers
            </label>
            <label className="cc-toggle">
              <input type="checkbox" checked={showCentres} onChange={e => setShowCentres(e.target.checked)} />
              <span className="cc-dot centre" /> Distribution Centres
            </label>
            <label className="cc-toggle">
              <input type="checkbox" checked={showRoutes} onChange={e => setShowRoutes(e.target.checked)} />
              <span className="cc-dot route" /> Routes
            </label>
          </div>
        </div>

        <div className="cc-leaflet-wrap">
          <MapContainer
            key={`${mapCenter[0].toFixed(3)}-${mapCenter[1].toFixed(3)}`}
            center={mapCenter}
            zoom={12}
            scrollWheelZoom={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* Active volunteer assignment routes */}
            {showRoutes &&
              state.collections.map(col => {
                if (!col.assignedVolunteerId || col.collectionStatus === 'Collection Completed') return null
                const vol = state.volunteers.find(v => v.id === col.assignedVolunteerId)
                if (!vol) return null
                return (
                  <Polyline
                    key={`route-${col.id}`}
                    positions={[
                      [vol.latitude, vol.longitude],
                      [col.latitude, col.longitude],
                    ]}
                    pathOptions={{ color: '#2563eb', weight: 3, dashArray: '6 6', opacity: 0.8 }}
                  />
                )
              })}

            {/* Suggested optimal rescue route for selected request */}
            {showRoutes && suggestedRoute && (
              <Polyline
                positions={suggestedRoute.points}
                pathOptions={{ color: '#176b4d', weight: 3.5, dashArray: '4 8', opacity: 0.75 }}
              />
            )}

            {/* Donor & Collection locations */}
            {activeRequests.map(req => {
              const isPending = req.status === 'Pending' || req.status === 'Accepted'
              if (isPending && !showPending) return null
              if (!isPending && !showDonors) return null
              const urgency = assessUrgency(req)
              const fillColor =
                urgency.level === 'Critical' && isPending
                  ? '#dc2626'
                  : isPending
                    ? '#e9763c'
                    : '#176b4d'
              const isSelected = selectedRequest?.id === req.id
              return (
                <CircleMarker
                  key={req.id}
                  center={[req.latitude, req.longitude]}
                  radius={isSelected ? 12 : isPending ? 9 : 7}
                  pathOptions={{
                    color: isSelected ? '#104c37' : '#ffffff',
                    weight: isSelected ? 4 : 2.5,
                    fillColor,
                    fillOpacity: 0.95,
                  }}
                  eventHandlers={{ click: () => setSelectedRequestId(req.id) }}
                >
                  <Popup>
                    <div style={{ minWidth: 190 }}>
                      <strong>{req.establishmentName}</strong>
                      <div style={{ fontSize: 12, marginTop: 3 }}>
                        {req.foodName} ({req.quantityKg} kg)
                      </div>
                      <div style={{ fontSize: 11, color: '#555', marginTop: 2 }}>{req.pickupLocation}</div>
                      <div style={{ fontSize: 11, marginTop: 4 }}>
                        Urgency: <b>{urgency.level}</b> · Status: <b>{req.status}</b>
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              )
            })}

            {/* Volunteers */}
            {showVolunteers &&
              state.volunteers.map(vol => {
                const fillColor =
                  vol.status === 'Available' ? '#0284c7' : vol.status === 'Assigned' ? '#7c3aed' : '#475569'
                return (
                  <CircleMarker
                    key={vol.id}
                    center={[vol.latitude, vol.longitude]}
                    radius={8}
                    pathOptions={{ color: '#ffffff', weight: 2.5, fillColor, fillOpacity: 0.95 }}
                  >
                    <Popup>
                      <div style={{ minWidth: 180 }}>
                        <strong>{vol.name}</strong> ({vol.status})
                        <div style={{ fontSize: 12, marginTop: 3 }}>
                          {vol.vehicle} · Cap {vol.capacityKg} kg
                        </div>
                        {vol.currentTaskSummary && (
                          <div style={{ fontSize: 11, color: '#444', marginTop: 3 }}>{vol.currentTaskSummary}</div>
                        )}
                      </div>
                    </Popup>
                  </CircleMarker>
                )
              })}

            {/* Distribution Centres */}
            {showCentres &&
              state.distributionCentres.map(centre => (
                <CircleMarker
                  key={centre.id}
                  center={[centre.latitude, centre.longitude]}
                  radius={10}
                  pathOptions={{ color: '#fef3c7', weight: 3, fillColor: '#7c2d12', fillOpacity: 0.95 }}
                >
                  <Popup>
                    <div style={{ minWidth: 190 }}>
                      <strong>{centre.name}</strong>
                      <div style={{ fontSize: 12, marginTop: 3 }}>{centre.type}</div>
                      <div style={{ fontSize: 11, color: '#555', marginTop: 2 }}>{centre.address}</div>
                      <div style={{ fontSize: 11, marginTop: 4 }}>
                        Capacity: {centre.dailyCapacityBeneficiaries} beneficiaries/day
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
          </MapContainer>
        </div>
      </div>

      {/* Nearby Requests & Route Planner Side Panel */}
      <aside className="cc-route-planner panel">
        <div className="panel-head">
          <h3>
            <Route size={16} /> Route & Proximity Planner
          </h3>
        </div>

        <label className="cc-select-label">
          Focus food request
          <select
            value={selectedRequest?.id || ''}
            onChange={e => setSelectedRequestId(e.target.value)}
          >
            {activeRequests.map(r => (
              <option key={r.id} value={r.id}>
                {r.establishmentName} — {r.foodName} ({r.status})
              </option>
            ))}
          </select>
        </label>

        {selectedRequest && (
          <>
            <div className="cc-planner-card">
              <div className="cc-planner-title">
                <MapPin size={14} /> <strong>{selectedRequest.establishmentName}</strong>
              </div>
              <p>{selectedRequest.pickupLocation}</p>
              <div className="cc-planner-meta">
                <span>{selectedRequest.quantityKg} kg</span>
                <span>{selectedRequest.status}</span>
                <span>Urgency: {assessUrgency(selectedRequest).level}</span>
              </div>
            </div>

            {suggestedRoute && (
              <div className="cc-suggested-route">
                <div className="cc-suggested-head">
                  <Sparkles size={14} /> Suggested Optimal Rescue Route
                </div>
                <ol className="cc-route-steps">
                  <li>
                    <b>{suggestedRoute.volunteer.name}</b> ({suggestedRoute.volunteer.vehicle})
                    <small>{suggestedRoute.pickupDistKm} km to donor</small>
                  </li>
                  <li>
                    Pickup: <b>{selectedRequest.foodName}</b>
                    <small>{selectedRequest.quantityKg} kg</small>
                  </li>
                  <li>
                    Deliver to: <b>{suggestedRoute.centre.name}</b>
                    <small>{suggestedRoute.dropDistKm} km · Total {suggestedRoute.totalKm} km</small>
                  </li>
                </ol>
                {!selectedRequest.assignedVolunteerId && selectedRequest.status !== 'Declined' && (
                  <button
                    className="btn btn-primary btn-small"
                    style={{ width: '100%' }}
                    onClick={() => {
                      onAssignVolunteer(selectedRequest.id, suggestedRoute.volunteer.id)
                      notify(
                        `Assigned nearest volunteer ${suggestedRoute.volunteer.name} (${suggestedRoute.pickupDistKm} km away)`,
                      )
                    }}
                  >
                    <Navigation size={13} /> Assign Nearest Volunteer ({suggestedRoute.volunteer.name})
                  </button>
                )}
              </div>
            )}

            <div className="cc-planner-section">
              <h4>
                <Bike size={14} /> Nearest Volunteers
              </h4>
              <div className="cc-mini-list">
                {nearestVolunteers.slice(0, 3).map(({ volunteer, distanceKm, etaMinutes }) => (
                  <div className="cc-mini-row" key={volunteer.id}>
                    <div>
                      <strong>{volunteer.name}</strong>
                      <small>
                        {distanceKm} km · ~{etaMinutes} min · {volunteer.status}
                      </small>
                    </div>
                    <button
                      className="btn btn-outline btn-small"
                      onClick={() => {
                        onAssignVolunteer(selectedRequest.id, volunteer.id)
                        notify(`${volunteer.name} assigned to ${selectedRequest.establishmentName}`)
                      }}
                    >
                      {selectedRequest.assignedVolunteerId === volunteer.id ? 'Assigned' : 'Assign'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="cc-planner-section">
              <h4>
                <Clock3 size={14} /> Nearby Pending Requests
              </h4>
              {nearbyPendingRequests.length === 0 ? (
                <p className="cc-muted-note">No other pending requests nearby.</p>
              ) : (
                <div className="cc-mini-list">
                  {nearbyPendingRequests.map(({ request, distanceKm, urgency }) => (
                    <div
                      className="cc-mini-row clickable"
                      key={request.id}
                      onClick={() => setSelectedRequestId(request.id)}
                    >
                      <div>
                        <strong>{request.establishmentName}</strong>
                        <small>
                          {request.foodName} · {distanceKm} km · {urgency.level}
                        </small>
                      </div>
                      <span className={`cc-urgency-pill ${urgency.level.toLowerCase()}`}>{urgency.level}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="cc-planner-section">
              <h4>
                <Building2 size={14} /> Nearest Distribution Centres
              </h4>
              <div className="cc-mini-list">
                {nearestCentres.slice(0, 2).map(({ centre, distanceKm }) => (
                  <div className="cc-mini-row" key={centre.id}>
                    <div>
                      <strong>{centre.name}</strong>
                      <small>
                        {centre.type} · {distanceKm} km away
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
