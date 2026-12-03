import { useMemo, useState } from 'react'
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import {
  Bell, Bike, Building2, ChartNoAxesCombined, CheckCircle2, CircleUserRound, Clock3,
  ArrowRight, Leaf, MapPin, Menu, Navigation, PackageCheck, Plus, Search, Settings,
  ShieldCheck, Sprout, TrendingUp, Truck, UserCheck, Users, Utensils, X, Archive,
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CircleMarker, MapContainer, Popup, TileLayer, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { chartData, donations as fallbackDonations, Role } from './data'
import { RescueProvider, useRescue } from './context/RescueContext'
import { AdminControlCentre, ControlCentreTab } from './components/AdminControlCentre'
import { HeroSection } from './components/HeroSection'
import { assessUrgency, formatDateTimeShort } from './lib/rescueEngine'
import type { CollectionStatus, EstablishmentType, FoodRequest } from './types'

const roleNames: Record<Role, string> = {
  donor: 'Donor',
  ngo: 'NGO',
  volunteer: 'Volunteer',
  admin: 'Administrator',
}

function Navbar() {
  const [open, setOpen] = useState(false)
  return (
    <header className="navbar">
      <Link className="brand" to="/">
        <span className="brand-mark">
          <Sprout size={22} />
        </span>
        <span>FoodBridge</span>
      </Link>
      <nav className={open ? 'nav-links open' : 'nav-links'}>
        <Link to="/" onClick={() => setOpen(false)}>
          Home
        </Link>
        <a href="/#how" onClick={() => setOpen(false)}>
          How It Works
        </a>
        <Link to="/available" onClick={() => setOpen(false)}>
          Available Food
        </Link>
        <Link to="/impact" onClick={() => setOpen(false)}>
          Impact
        </Link>
        <a href="/#about" onClick={() => setOpen(false)}>
          About Us
        </a>
      </nav>
      <div className="nav-actions">
        <Link className="btn btn-ghost" to="/login">
          Login
        </Link>
        <Link className="btn btn-primary" to="/register">
          Donate Food <ArrowRight size={16} />
        </Link>
      </div>
      <button className="menu-btn" aria-label="Toggle menu" onClick={() => setOpen(!open)}>
        {open ? <X /> : <Menu />}
      </button>
    </header>
  )
}

function Landing() {
  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <section className="section" id="how">
          <div className="section-heading">
            <span>How it works</span>
            <h2>From surplus to support in four steps</h2>
          </div>
          <div className="steps">
            {[
              [<PackageCheck />, '01', 'Post a donation', 'Share details about your surplus food and pickup window.'],
              [<Search />, '02', 'Get matched', 'Nearby NGOs find donations that fit their needs.'],
              [<Bike />, '03', 'Volunteer pickup', 'A volunteer collects and coordinates delivery.'],
              [<HeartIcon />, '04', 'Deliver & track', 'Food reaches its destination and impact is recorded.'],
            ].map(([icon, num, title, text]) => (
              <div className="step-card" key={String(title)}>
                <div className="step-icon">{icon}</div>
                <small>{num}</small>
                <h3>{title as string}</h3>
                <p>{text as string}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="section food-section">
          <div className="section-heading row-heading">
            <div>
              <span>Live rescue availability</span>
              <h2>Surplus food donations ready for collection</h2>
            </div>
            <Link to="/available" className="text-link">
              View all donations <ArrowRight size={16} />
            </Link>
          </div>
          <FoodGrid limit={3} />
        </section>
        <section className="cta" id="about">
          <div>
            <span>Join the movement</span>
            <h2>
              Every meal matters.
              <br />
              Make yours count.
            </h2>
          </div>
          <Link className="btn btn-light btn-large" to="/register">
            Become a FoodBridge partner <ArrowRight size={18} />
          </Link>
        </section>
      </main>
      <Footer />
    </>
  )
}

function HeartIcon() {
  return <Leaf />
}

function FoodGrid({ limit, ngoMode = false }: { limit?: number; ngoMode?: boolean }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [selectedDonation, setSelectedDonation] = useState<FoodRequest | null>(null)
  const navigate = useNavigate()
  const { state } = useRescue()

  const activeItems = state.requests.filter(r => r.status !== 'Declined' && r.status !== 'Collection Completed')
  const filtered = activeItems.filter(
    d =>
      (category === 'All' || d.foodCategory === category) &&
      (`${d.foodName} ${d.establishmentName} ${d.pickupLocation}`.toLowerCase().includes(query.toLowerCase())),
  )

  return (
    <div>
      {limit === undefined && (
        <div className="search-row">
          <label className="search-box">
            <Search size={18} />
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search establishment, food category, or location" />
          </label>
          <select value={category} onChange={e => setCategory(e.target.value)}>
            <option>All</option>
            <option>Cooked meals</option>
            <option>Bakery</option>
            <option>Fruits</option>
            <option>Groceries</option>
          </select>
        </div>
      )}
      <div className="ngo-donation-grid">
        {filtered.slice(0, limit).map(d => {
          const urgency = assessUrgency(d)
          return (
            <article className="ngo-donation-card" key={d.id}>
              <div className="ngo-card-top">
                <div className="ngo-card-title-group">
                  <span className="ngo-card-icon" aria-hidden="true">
                    {d.foodCategory === 'Fruits' || d.foodCategory === 'Groceries' ? (
                      <Leaf size={19} />
                    ) : d.foodCategory === 'Bakery' ? (
                      <PackageCheck size={19} />
                    ) : (
                      <Building2 size={19} />
                    )}
                  </span>
                  <div>
                    <span className="ngo-card-est-type">{d.establishmentType}</span>
                    <h3>{d.establishmentName}</h3>
                  </div>
                </div>
                <span className={`ngo-urgency-badge ${urgency.level.toLowerCase()}`}>
                  {urgency.level}
                </span>
              </div>

              <div className="ngo-card-category-row">
                <span className="ngo-cat-pill">{d.foodCategory}</span>
                <span className="ngo-type-note">{d.foodName}</span>
              </div>

              <dl className="ngo-card-specs">
                <div>
                  <dt>
                    <PackageCheck size={14} /> Available quantity
                  </dt>
                  <dd>
                    {d.availableQuantity} {d.quantityUnit} ({d.servings} meals)
                  </dd>
                </div>
                <div>
                  <dt>
                    <Clock3 size={14} /> Preparation time
                  </dt>
                  <dd>{formatDateTimeShort(d.preparationTime)}</dd>
                </div>
                <div>
                  <dt>
                    <MapPin size={14} /> Pickup location
                  </dt>
                  <dd>
                    {d.pickupLocation}, {d.city}
                  </dd>
                </div>
                <div>
                  <dt>
                    <Clock3 size={14} /> Safe consumption deadline
                  </dt>
                  <dd className={urgency.level === 'Critical' ? 'ngo-deadline-urgent' : ''}>
                    {formatDateTimeShort(d.safeConsumptionDeadline)}
                  </dd>
                </div>
              </dl>

              <div className="ngo-card-footer">
                <span className="ngo-status-indicator">
                  <span className="ngo-status-dot" /> {d.status}
                </span>
                <div className="ngo-card-actions">
                  <button
                    type="button"
                    className="btn btn-small btn-outline"
                    onClick={() => setSelectedDonation(d)}
                  >
                    View Details
                  </button>
                  {ngoMode && (
                    <button
                      type="button"
                      className="btn btn-small btn-primary"
                      onClick={() => navigate('/ngo')}
                    >
                      Request
                    </button>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>

      {selectedDonation && (
        <div className="modal-backdrop" onMouseDown={() => setSelectedDonation(null)}>
          <div className="modal" onMouseDown={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <span>SURPLUS FOOD DONATION DETAILS</span>
                <h2>{selectedDonation.establishmentName}</h2>
              </div>
              <button type="button" onClick={() => setSelectedDonation(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="cc-detail-grid">
              <div>
                <span>Food Category & Item</span>
                <strong>
                  {selectedDonation.foodCategory} — {selectedDonation.foodName}
                </strong>
              </div>
              <div>
                <span>Urgency Status</span>
                <strong>{assessUrgency(selectedDonation).level} Priority</strong>
              </div>
              <div>
                <span>Available Quantity</span>
                <strong>
                  {selectedDonation.availableQuantity} {selectedDonation.quantityUnit} ({selectedDonation.quantityKg} kg · ~
                  {selectedDonation.servings} meals)
                </strong>
              </div>
              <div>
                <span>Preparation Time</span>
                <strong>{formatDateTimeShort(selectedDonation.preparationTime)}</strong>
              </div>
              <div>
                <span>Safe Consumption Deadline</span>
                <strong>{formatDateTimeShort(selectedDonation.safeConsumptionDeadline)}</strong>
              </div>
              <div>
                <span>Storage Conditions</span>
                <strong>{selectedDonation.storageConditions}</strong>
              </div>
            </div>
            <div className="cc-vol-task-box" style={{ marginTop: 12 }}>
              <span>Pickup Location</span>
              <p>
                {selectedDonation.pickupLocation}, {selectedDonation.city}
              </p>
            </div>
            {selectedDonation.notes && (
              <div className="cc-vol-task-box" style={{ marginTop: 10 }}>
                <span>Collection Notes</span>
                <p>{selectedDonation.notes}</p>
              </div>
            )}
            <div className="modal-actions" style={{ marginTop: 16 }}>
              <button type="button" className="btn btn-outline" onClick={() => setSelectedDonation(null)}>
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setSelectedDonation(null)
                  navigate(ngoMode ? '/ngo' : '/login')
                }}
              >
                {ngoMode ? 'Proceed to NGO Request' : 'Sign In to Coordinate Pickup'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Available() {
  return (
    <>
      <Navbar />
      <main className="page page-light">
        <div className="page-heading">
          <span>Available food</span>
          <h1>Discover nearby donations</h1>
        </div>
        <FoodGrid ngoMode />
      </main>
      <Footer />
    </>
  )
}

function Impact() {
  return (
    <>
      <Navbar />
      <main className="page page-light">
        <div className="page-heading">
          <span>Our impact</span>
          <h1>Every number tells a story</h1>
        </div>
        <div className="analytics-grid">
          <div className="chart-card">
            <h3>Food rescued & meals shared</h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorMeals" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#176b4d" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#176b4d" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Area type="monotone" dataKey="meals" stroke="#176b4d" fill="url(#colorMeals)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-card">
            <h3>Donations by category</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={[
                    { name: 'Meals', value: 38 },
                    { name: 'Bakery', value: 24 },
                    { name: 'Produce', value: 22 },
                    { name: 'Groceries', value: 16 },
                  ]}
                  dataKey="value"
                  outerRadius={105}
                  fill="#176b4d"
                  label
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-brand">
        <Link className="brand" to="/">
          <span className="brand-mark">
            <Sprout size={22} />
          </span>
          <span>FoodBridge</span>
        </Link>
        <p>Connecting surplus food with people and organizations that need it.</p>
      </div>
      <div>
        <h4>Platform</h4>
        <Link to="/available">Available Food</Link>
        <Link to="/impact">Impact</Link>
        <Link to="/register">Become a Partner</Link>
      </div>
      <div>
        <h4>Support</h4>
        <a href="#about">About Us</a>
        <a href="#how">How It Works</a>
        <a href="mailto:hello@foodbridge.org">Contact</a>
      </div>
      <div>
        <h4>Estimate</h4>
        <p>Meals are estimated using one meal per 0.3 kg of rescued food. Values are indicative, not exact.</p>
      </div>
    </footer>
  )
}

function Dashboard({ role }: { role: Role }) {
  const [sidebar, setSidebar] = useState(false)
  const [modal, setModal] = useState(false)
  const [toast, setToast] = useState('')
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [adminTab, setAdminTab] = useState<ControlCentreTab>('overview')
  const [activeNavIdx, setActiveNavIdx] = useState(0)

  const { state, stats: ccStats, submitFoodRequest, markNotificationRead } = useRescue()

  const adminNav: [ControlCentreTab, string, React.ReactNode][] = [
    ['overview', 'Control Centre', <ChartNoAxesCombined />],
    ['requests', 'Live Requests', <PackageCheck />],
    ['volunteers', 'Volunteers', <Users />],
    ['collections', 'Collections', <Bike />],
    ['inventory', 'Central Inventory', <Archive />],
    ['distribution', 'Distribution', <Truck />],
    ['map', 'Rescue Map', <MapPin />],
    ['notifications', 'Notifications', <Bell />],
  ]

  const roleNav =
    role === 'donor'
      ? [
          ['Overview', 'chart'],
          ['Create Donation', 'plus'],
          ['My Donations', 'package'],
          ['Requests', 'users'],
          ['Pickup Map', 'map'],
        ]
      : role === 'ngo'
        ? [
            ['Overview', 'chart'],
            ['Discover Food', 'search'],
            ['My Requests', 'package'],
            ['Map View', 'map'],
          ]
        : [
            ['Overview', 'chart'],
            ['Available Tasks', 'bike'],
            ['My Assignments', 'package'],
            ['Completed', 'clock'],
          ]

  const labels: Record<string, React.ReactNode> = {
    chart: <ChartNoAxesCombined />,
    plus: <Plus />,
    package: <PackageCheck />,
    users: <Users />,
    clock: <Clock3 />,
    search: <Search />,
    map: <MapPin />,
    leaf: <Leaf />,
    bike: <Bike />,
    trend: <TrendingUp />,
    settings: <Settings />,
  }

  const stats =
    role === 'ngo'
      ? [
          [String(state.ngoRequests.filter(n => n.status === 'Approved').length + 84), 'Donations received', 'package'],
          [String(state.ngoRequests.filter(n => n.status === 'Pending').length), 'Pending requests', 'clock'],
          [String(ccStats.foodAwaitingDistributionKg) + ' kg', 'Ready for distribution', 'utensils'],
          [String(1240 + ccStats.totalBeneficiariesHelped), 'People served', 'users'],
        ]
      : role === 'volunteer'
        ? [
            [
              String(state.volunteers.reduce((s, v) => s + v.completedAssignments, 0)),
              'Team deliveries completed',
              'package',
            ],
            [
              String(
                state.collections.filter(
                  c => c.collectionStatus === 'Assigned' || c.collectionStatus === 'Volunteer On The Way',
                ).length +
                  state.distributions.filter(
                    d => d.distributionStatus === 'Volunteer Assigned' || d.distributionStatus === 'In Transit',
                  ).length,
              ),
              'Active assignments',
              'bike',
            ],
            [String(ccStats.foodCollectedKg) + ' kg', 'Collected to inventory', 'leaf'],
            [String(ccStats.totalBeneficiariesHelped), 'Beneficiaries helped', 'users'],
          ]
        : [
            [String(state.requests.length), 'Total donations', 'package'],
            [
              String(state.requests.filter(r => r.status === 'Pending' || r.status === 'Accepted').length),
              'Active listings',
              'clock',
            ],
            [
              String(state.requests.filter(r => r.status === 'Collection Completed').length),
              'Completed pickups',
              'check',
            ],
            [`${state.requests.reduce((s, r) => s + r.quantityKg, 0).toFixed(1)} kg`, 'Food donated', 'leaf'],
          ]

  const unreadNotifications = state.notifications.filter(n => !n.read)

  const notify = (text: string) => {
    setToast(text)
    window.setTimeout(() => setToast(''), 3200)
  }

  return (
    <div className="dashboard">
      {toast && (
        <div className="toast">
          <CheckCircle2 size={18} />
          {toast}
        </div>
      )}
      <aside className={sidebar ? 'sidebar open' : 'sidebar'}>
        <Link className="brand dashboard-brand" to="/">
          <span className="brand-mark">
            <Sprout size={20} />
          </span>
          <span>FoodBridge</span>
        </Link>
        <div className="side-role">{roleNames[role]} workspace</div>
        <nav>
          {role === 'admin'
            ? adminNav.map(([tabKey, label, icon]) => (
                <button
                  key={tabKey}
                  className={adminTab === tabKey ? 'active' : ''}
                  onClick={() => {
                    setAdminTab(tabKey)
                    setSidebar(false)
                  }}
                >
                  {icon}
                  <span>{label}</span>
                </button>
              ))
            : roleNav.map(([label, icon], i) => (
                <button
                  className={activeNavIdx === i ? 'active' : ''}
                  key={label}
                  onClick={() => {
                    setActiveNavIdx(i)
                    setSidebar(false)
                    if (role === 'donor' && label === 'Create Donation') setModal(true)
                    if (role === 'donor' && label === 'Pickup Map') {
                      document.getElementById('donor-pickup-map')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                    }
                    if (role === 'donor' && label === 'Requests') {
                      document.getElementById('donor-requests-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                    }
                  }}
                >
                  {labels[icon]}
                  <span>{label}</span>
                </button>
              ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="cc-role-switch-links">
            <span>Switch Workspace</span>
            <div>
              <Link to="/admin">Admin</Link>
              <Link to="/donor">Donor</Link>
              <Link to="/volunteer">Volunteer</Link>
              <Link to="/ngo">NGO</Link>
            </div>
          </div>
          <Link to="/">
            <CircleUserRound />
            <span>Sign out</span>
          </Link>
        </div>
      </aside>

      <div className="dash-main">
        <header className="dash-header">
          <button className="menu-btn dash-menu" onClick={() => setSidebar(!sidebar)}>
            <Menu />
          </button>
          <div>
            <small>{role === 'admin' ? 'Central Operations' : 'Good morning,'}</small>
            <h2>
              {role === 'admin'
                ? 'Central Food Rescue Control Centre'
                : role === 'ngo'
                  ? 'Hope Foundation'
                  : role === 'volunteer'
                    ? 'Volunteer Dispatch Portal'
                    : 'Green Spoon Restaurant'}
            </h2>
          </div>
          <div className="dash-actions">
            <button
              className="icon-button"
              aria-label="Notifications"
              onClick={() => setNotificationOpen(!notificationOpen)}
            >
              <Bell />
              {unreadNotifications.length > 0 && <span>{unreadNotifications.length}</span>}
            </button>
            <div className="avatar">
              {role === 'admin' ? 'A' : role === 'ngo' ? 'HF' : role === 'volunteer' ? 'V' : 'GS'}
            </div>
          </div>

          {notificationOpen && (
            <div className="notification-pop">
              <div className="notification-head">
                <b>Live Notifications ({unreadNotifications.length} unread)</b>
                <button
                  onClick={() => {
                    markNotificationRead()
                    notify('All notifications marked as read')
                  }}
                >
                  Mark all read
                </button>
              </div>
              <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                {state.notifications.slice(0, 6).map(n => (
                  <div
                    key={n.id}
                    className={n.read ? 'notification-item' : 'notification-item unread'}
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      markNotificationRead(n.id)
                      if (role === 'admin' && n.relatedTab) {
                        setAdminTab(n.relatedTab as ControlCentreTab)
                      }
                      setNotificationOpen(false)
                    }}
                  >
                    <span>
                      {n.category === 'urgent_collection' || n.category === 'deadline_warning' ? (
                        <Clock3 />
                      ) : n.category === 'volunteer_assigned' ? (
                        <UserCheck />
                      ) : (
                        <PackageCheck />
                      )}
                    </span>
                    <div>
                      <b>{n.title}</b>
                      <small>{n.message}</small>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </header>

        <main className="dash-content">
          <div className="dash-title">
            <div>
              <span>{role === 'admin' ? 'Control centre hub' : 'Dashboard overview'}</span>
              <h1>{role === 'admin' ? 'Central Food Rescue Control Centre' : 'Share Food. Save Lives.'}</h1>
            </div>
            {role === 'donor' && (
              <button className="btn btn-primary" onClick={() => setModal(true)}>
                <Plus size={17} /> Create Donation
              </button>
            )}
          </div>

          {role !== 'admin' && (
            <div className="dash-stats">
              {stats.map(([value, label, icon]) => (
                <div className="dash-stat" key={label}>
                  <div className={`stat-tile ${icon}`}>
                    {icon === 'leaf' ? (
                      <Leaf />
                    ) : icon === 'bike' ? (
                      <Bike />
                    ) : icon === 'map' ? (
                      <MapPin />
                    ) : icon === 'utensils' ? (
                      <Utensils />
                    ) : icon === 'check' ? (
                      <CheckCircle2 />
                    ) : icon === 'users' ? (
                      <Users />
                    ) : icon === 'clock' ? (
                      <Clock3 />
                    ) : (
                      <PackageCheck />
                    )}
                  </div>
                  <div>
                    <strong>{value}</strong>
                    <span>{label}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {role === 'ngo' ? (
            <NgoPanel notify={notify} />
          ) : role === 'volunteer' ? (
            <VolunteerPanel notify={notify} />
          ) : role === 'admin' ? (
            <AdminControlCentre activeTab={adminTab} onTabChange={setAdminTab} notify={notify} />
          ) : (
            <DonorPanel notify={notify} />
          )}
        </main>
      </div>

      {modal && (
        <DonationModal
          close={() => setModal(false)}
          save={async input => {
            await submitFoodRequest(input)
            setModal(false)
            notify('Donation submitted & synced live to Central Food Rescue Control Centre!')
          }}
        />
      )}
    </div>
  )
}

function DonorPanel({ notify }: { notify: (text: string) => void }) {
  const [filter, setFilter] = useState('All')
  const { state, respondNgoRequest } = useRescue()

  const listedDonations = state.requests
  const visibleDonations = listedDonations.filter(item => {
    if (filter === 'All') return true
    if (filter === 'Available') return item.status === 'Pending' || item.status === 'Accepted'
    return item.status !== 'Pending' && item.status !== 'Accepted'
  })

  const [selectedId, setSelectedId] = useState<string>(listedDonations[0]?.id || '')
  const currentLocation = listedDonations.find(item => item.id === selectedId) || listedDonations[0]

  return (
    <>
      <div className="donor-welcome">
        <div className="welcome-copy">
          <span>YOUR FOOD RESCUE SNAPSHOT</span>
          <h2>Small actions. Lasting impact.</h2>
          <p>
            Your donations sync directly with the Central Food Rescue Control Centre. Track real-time volunteer
            assignment, collection progress, and partner requests below.
          </p>
        </div>
        <div className="welcome-badges">
          <div>
            <strong>92%</strong>
            <span>pickup success</span>
          </div>
          <div>
            <strong>4.9★</strong>
            <span>partner rating</span>
          </div>
        </div>
      </div>

      <div className="dash-grid donor-top-grid">
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Donation activity</h3>
              <span className="panel-subtitle">Food listings shared over the last 6 months</span>
            </div>
            <select>
              <option>Last 6 months</option>
            </select>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="dashGreen" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#176b4d" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#176b4d" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Area type="monotone" dataKey="donations" stroke="#176b4d" strokeWidth={3} fill="url(#dashGreen)" />
            </AreaChart>
          </ResponsiveContainer>
          <div className="chart-footnote">
            <TrendingUp size={15} />
            <b>+18%</b> more donations than the previous period
          </div>
        </div>
        <div className="panel impact-panel">
          <h3>Impact this month</h3>
          <p className="panel-subtitle">Your contribution is adding up</p>
          <div className="impact-ring">
            <div>
              <strong>{Math.round(listedDonations.reduce((s, r) => s + r.quantityKg, 0))}</strong>
              <span>kg listed</span>
            </div>
          </div>
          <div className="impact-mini">
            <span>
              <b>{listedDonations.reduce((s, r) => s + r.servings, 0)}</b> estimated meals
            </span>
            <span>
              <b>{Math.round(listedDonations.reduce((s, r) => s + r.quantityKg, 0) * 0.6)} kg</b> CO₂ avoided
            </span>
          </div>
          <p className="estimate-note">Meal and emissions figures are estimates.</p>
        </div>
      </div>

      <div className="section-title-row">
        <div>
          <span>DONATION MANAGEMENT</span>
          <h2>Your live listings ({visibleDonations.length})</h2>
        </div>
        <div className="filter-pills">
          {['All', 'Available', 'Active Rescue'].map(option => (
            <button
              className={filter === option ? 'selected' : ''}
              onClick={() => setFilter(option)}
              key={option}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="donor-listings">
        {visibleDonations.slice(0, 6).map((item, idx) => {
          const urgency = assessUrgency(item)
          const img = item.imageUrl || fallbackDonations[idx % fallbackDonations.length].image
          const assignedVol = state.volunteers.find(v => v.id === item.assignedVolunteerId)
          return (
            <article className="donor-listing" key={item.id}>
              <img src={img} alt={item.foodName} />
              <div className="listing-main">
                <div className="listing-category">
                  {item.foodCategory} <span>·</span> {item.foodType} <span>·</span> {item.establishmentName}
                </div>
                <h3>{item.foodName}</h3>
                <p>
                  <MapPin size={14} />
                  {item.pickupLocation}, {item.city}
                </p>
                <div className="listing-bottom">
                  <span>
                    <PackageCheck size={14} />
                    {item.availableQuantity} {item.quantityUnit} ({item.quantityKg} kg) · {item.servings} servings
                  </span>
                  <span>
                    <Clock3 size={14} />
                    Safe until {formatDateTimeShort(item.safeConsumptionDeadline)}
                  </span>
                  <span>
                    <Leaf size={14} />
                    {item.storageConditions}
                  </span>
                </div>
                {item.notes && <p className="listing-description">{item.notes}</p>}
              </div>
              <div className="listing-side">
                <span className={`table-status ${item.status === 'Pending' ? 'requested' : ''}`}>{item.status}</span>
                <span className={`cc-urgency-pill ${urgency.level.toLowerCase()}`}>{urgency.level} Urgency</span>
                {assignedVol && <small style={{ color: 'var(--muted)', fontSize: 10 }}>Volunteer: {assignedVol.name}</small>}
                <button
                  className="text-button"
                  onClick={() => {
                    setSelectedId(item.id)
                    document.getElementById('donor-pickup-map')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  }}
                >
                  View pickup location <ArrowRight size={14} />
                </button>
              </div>
            </article>
          )
        })}
      </div>

      {currentLocation && (
        <>
          <div className="section-title-row pickup-title">
            <div>
              <span>DONOR PICKUP POINT</span>
              <h2>Where partners collect your food</h2>
            </div>
            <a
              className="map-directions"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${currentLocation.pickupLocation}, ${currentLocation.city}`)}`}
              target="_blank"
              rel="noreferrer"
            >
              <Navigation size={15} /> Open directions
            </a>
          </div>
          <section className="pickup-card" id="donor-pickup-map">
            <div className="pickup-map">
              <LocationMap
                locations={listedDonations.slice(0, 6)}
                selected={currentLocation}
                onSelect={loc => setSelectedId(loc.id)}
              />
            </div>
            <div className="pickup-info">
              <span className="map-label">
                <MapPin size={15} /> PICKUP LOCATION
              </span>
              <h3>{currentLocation.establishmentName}</h3>
              <p className="pickup-address">
                {currentLocation.pickupLocation}, {currentLocation.city}
              </p>
              <div className="pickup-info-row">
                <span>Map coordinates</span>
                <b>
                  {currentLocation.latitude.toFixed(5)}, {currentLocation.longitude.toFixed(5)}
                </b>
              </div>
              <div className="pickup-info-row">
                <span>Safe consumption</span>
                <b>{formatDateTimeShort(currentLocation.safeConsumptionDeadline)}</b>
              </div>
              <div className="pickup-info-row">
                <span>On-site contact</span>
                <b>{currentLocation.donorContact || '+91 98765 43210'}</b>
              </div>
              <div className="pickup-info-row">
                <span>Current status</span>
                <b>{currentLocation.status}</b>
              </div>
              <a
                className="btn btn-primary directions-btn"
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${currentLocation.pickupLocation}, ${currentLocation.city}`)}`}
                target="_blank"
                rel="noreferrer"
              >
                <Navigation size={16} /> Get directions
              </a>
              <small>Exact pickup details are shared with the assigned volunteer and control centre.</small>
            </div>
          </section>
        </>
      )}

      <div className="section-title-row requests-title" id="donor-requests-section">
        <div>
          <span>NEEDS YOUR ATTENTION</span>
          <h2>Incoming partner requests</h2>
        </div>
      </div>
      <div className="request-cards">
        {state.ngoRequests.map(nr => {
          const reqItem = state.requests.find(r => r.id === nr.requestId)
          return (
            <article className="request-card" key={nr.id}>
              <div className="request-avatar">
                {nr.ngoName
                  .split(' ')
                  .map(w => w[0])
                  .join('')
                  .slice(0, 2)}
              </div>
              <div>
                <h3>{nr.ngoName}</h3>
                <p>
                  Requesting <b>{nr.requestedKg} kg</b> of {reqItem?.foodName || 'Food donation'} · {nr.beneficiaries}{' '}
                  people to serve
                </p>
                <span>
                  <MapPin size={13} /> {nr.distanceKm} away · Status: {nr.status}
                </span>
              </div>
              <div className="request-actions">
                {nr.status === 'Pending' ? (
                  <>
                    <button
                      className="btn btn-small btn-primary"
                      onClick={() => {
                        respondNgoRequest(nr.id, 'Approved')
                        notify(`${nr.ngoName} request approved & synced with Control Centre`)
                      }}
                    >
                      Accept
                    </button>
                    <button
                      className="btn btn-small btn-outline"
                      onClick={() => {
                        respondNgoRequest(nr.id, 'Declined')
                        notify(`${nr.ngoName} request declined`)
                      }}
                    >
                      Decline
                    </button>
                  </>
                ) : (
                  <span className="table-status">{nr.status}</span>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}

function LocationMap({
  locations,
  selected,
  onSelect,
}: {
  locations: FoodRequest[]
  selected: FoodRequest
  onSelect: (location: FoodRequest) => void
}) {
  return (
    <MapContainer
      key={`${selected.latitude}-${selected.longitude}`}
      center={[selected.latitude, selected.longitude]}
      zoom={13}
      scrollWheelZoom={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {locations.map(location => (
        <CircleMarker
          key={location.id}
          center={[location.latitude, location.longitude]}
          radius={location.id === selected.id ? 10 : 7}
          pathOptions={{
            color: '#fff',
            weight: 3,
            fillColor: location.id === selected.id ? '#e9763c' : '#176b4d',
            fillOpacity: 1,
          }}
          eventHandlers={{ click: () => onSelect(location) }}
        >
          <Popup>
            <b>{location.establishmentName}</b>
            <br />
            {location.pickupLocation}, {location.city}
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  )
}

function LocationPicker({
  position,
  onChange,
}: {
  position: [number, number]
  onChange: (position: [number, number]) => void
}) {
  useMapEvents({ click: event => onChange([event.latlng.lat, event.latlng.lng]) })
  return (
    <CircleMarker
      center={position}
      radius={10}
      pathOptions={{ color: '#fff', weight: 3, fillColor: '#e9763c', fillOpacity: 1 }}
    >
      <Popup>Food pickup point</Popup>
    </CircleMarker>
  )
}

function NgoPanel({ notify }: { notify: (text: string) => void }) {
  const { state, submitNgoRequest } = useRescue()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [showMap, setShowMap] = useState(false)

  const openRequests = state.requests.filter(
    r =>
      r.status !== 'Declined' &&
      r.status !== 'Collection Completed' &&
      (category === 'All' || r.foodCategory === category) &&
      `${r.foodName} ${r.establishmentName}`.toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <>
      <div className="dashboard-toolbar">
        <label className="search-box">
          <Search size={17} />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search available food" />
        </label>
        <select value={category} onChange={e => setCategory(e.target.value)}>
          <option value="All">All categories</option>
          <option>Cooked meals</option>
          <option>Bakery</option>
          <option>Fruits</option>
          <option>Groceries</option>
        </select>
        <button className="btn btn-outline" onClick={() => setShowMap(!showMap)}>
          {showMap ? 'Hide Map' : 'Map View'}
        </button>
      </div>

      {showMap && openRequests[0] && (
        <div className="panel" style={{ marginBottom: 16, height: 280, padding: 8 }}>
          <LocationMap locations={openRequests} selected={openRequests[0]} onSelect={() => {}} />
        </div>
      )}

      <div className="mini-food-grid">
        {openRequests.map((d, idx) => {
          const img = d.imageUrl || fallbackDonations[idx % fallbackDonations.length].image
          const alreadyRequested = state.ngoRequests.some(nr => nr.requestId === d.id && nr.ngoName === 'Hope Foundation')
          return (
            <article className="mini-food" key={d.id}>
              <img src={img} alt={d.foodName} />
              <div>
                <span className="match">{assessUrgency(d).level} priority</span>
                <h3>{d.foodName}</h3>
                <p>
                  <MapPin size={14} />
                  {d.establishmentName} · {d.availableQuantity} {d.quantityUnit}
                </p>
                <button
                  disabled={alreadyRequested}
                  onClick={async () => {
                    await submitNgoRequest({
                      requestId: d.id,
                      ngoName: 'Hope Foundation',
                      requestedKg: d.quantityKg,
                      beneficiaries: d.servings,
                    })
                    notify(`Partner request sent for ${d.foodName} & synced with Control Centre`)
                  }}
                >
                  {alreadyRequested ? 'Requested' : 'Request donation'}
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}

function VolunteerPanel({ notify }: { notify: (text: string) => void }) {
  const {
    state,
    assignVolunteerToRequest,
    updateCollectionStatus,
    updateDistributionStatus,
  } = useRescue()
  const [selectedVolId, setSelectedVolId] = useState(state.volunteers[0]?.id || 'vol-1')

  const activeVolunteer = state.volunteers.find(v => v.id === selectedVolId) || state.volunteers[0]

  const myCollections = useMemo(
    () => state.collections.filter(c => c.assignedVolunteerId === activeVolunteer?.id),
    [activeVolunteer?.id, state.collections],
  )
  const openCollections = useMemo(
    () => state.collections.filter(c => !c.assignedVolunteerId && c.collectionStatus === 'Pending'),
    [state.collections],
  )
  const myDistributions = useMemo(
    () => state.distributions.filter(d => d.assignedVolunteerId === activeVolunteer?.id),
    [activeVolunteer?.id, state.distributions],
  )

  const nextStatusMap: Partial<Record<CollectionStatus, { next: CollectionStatus; label: string }>> = {
    Assigned: { next: 'Volunteer On The Way', label: 'Start Pickup (On The Way)' },
    'Volunteer On The Way': { next: 'Food Collected', label: 'Mark Food Collected' },
    'Food Collected': { next: 'Collection Completed', label: 'Complete Collection' },
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 style={{ margin: 0 }}>Active Volunteer Profile</h3>
          <span className="panel-subtitle">
            Switch volunteer profile to execute live pickups & deliveries synced with Central Control Centre
          </span>
        </div>
        <select
          className="cc-inline-select"
          value={activeVolunteer?.id || ''}
          onChange={e => setSelectedVolId(e.target.value)}
        >
          {state.volunteers.map(v => (
            <option key={v.id} value={v.id}>
              {v.name} ({v.status} · {v.vehicle})
            </option>
          ))}
        </select>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h3>My Assigned Collection Tasks ({myCollections.length})</h3>
        </div>
        {myCollections.length === 0 ? (
          <p className="cc-muted-note">No collections currently assigned to {activeVolunteer?.name}. Accept an open pickup below.</p>
        ) : (
          <div className="task-list">
            {myCollections.map((c, i) => {
              const step = nextStatusMap[c.collectionStatus]
              return (
                <article className="task" key={c.id}>
                  <div className="task-index">{i + 1}</div>
                  <div className="task-info">
                    <h3>{c.foodName}</h3>
                    <p>
                      <MapPin size={15} /> {c.establishmentName} · {c.donorLocation}
                    </p>
                    <p>
                      <PackageCheck size={15} /> {c.quantityLabel}
                    </p>
                  </div>
                  <span className={`status ${c.collectionStatus === 'Collection Completed' ? 'open' : 'pickup'}`}>
                    {c.collectionStatus}
                  </span>
                  {step ? (
                    <button
                      className="btn btn-small btn-primary"
                      onClick={async () => {
                        await updateCollectionStatus(c.id, step.next)
                        notify(
                          step.next === 'Food Collected'
                            ? `${c.foodName} collected! Automatically added to Central Inventory.`
                            : `Updated ${c.foodName} to ${step.next}`,
                        )
                      }}
                    >
                      {step.label}
                    </button>
                  ) : (
                    <span className="table-status">Done</span>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </div>

      <div className="panel">
        <div className="panel-head">
          <h3>My Distribution Delivery Tasks ({myDistributions.length})</h3>
        </div>
        {myDistributions.length === 0 ? (
          <p className="cc-muted-note">No distribution deliveries assigned to {activeVolunteer?.name}.</p>
        ) : (
          <div className="task-list">
            {myDistributions.map((d, i) => (
              <article className="task" key={d.id}>
                <div className="task-index">{i + 1}</div>
                <div className="task-info">
                  <h3>{d.foodName} ({d.quantityAllocatedKg} kg)</h3>
                  <p>
                    <Building2 size={15} /> Deliver to: {d.distributionLocation}
                  </p>
                  <p>
                    <Users size={15} /> {d.beneficiariesServed} beneficiaries
                  </p>
                </div>
                <span className={`status ${d.distributionStatus === 'Distributed' ? 'open' : 'pickup'}`}>
                  {d.distributionStatus}
                </span>
                {d.distributionStatus === 'Volunteer Assigned' ? (
                  <button
                    className="btn btn-small btn-outline"
                    onClick={async () => {
                      await updateDistributionStatus(d.id, 'In Transit')
                      notify(`Distribution started: In Transit to ${d.distributionLocation}`)
                    }}
                  >
                    Start Delivery
                  </button>
                ) : d.distributionStatus === 'In Transit' ? (
                  <button
                    className="btn btn-small btn-primary"
                    onClick={async () => {
                      await updateDistributionStatus(d.id, 'Distributed')
                      notify(`Delivered ${d.quantityAllocatedKg} kg! Inventory & impact updated.`)
                    }}
                  >
                    Mark Distributed
                  </button>
                ) : (
                  <span className="table-status">Completed</span>
                )}
              </article>
            ))}
          </div>
        )}
      </div>

      <div className="panel">
        <div className="panel-head">
          <h3>Open Unassigned Pickups ({openCollections.length})</h3>
        </div>
        {openCollections.length === 0 ? (
          <p className="cc-muted-note">All current incoming requests have volunteers assigned.</p>
        ) : (
          <div className="task-list">
            {openCollections.map((c, i) => (
              <article className="task" key={c.id}>
                <div className="task-index">{i + 1}</div>
                <div className="task-info">
                  <h3>{c.foodName}</h3>
                  <p>
                    <MapPin size={15} /> {c.establishmentName} · {c.donorLocation}
                  </p>
                  <p>
                    <PackageCheck size={15} /> {c.quantityLabel}
                  </p>
                </div>
                <span className="status open">Available</span>
                <button
                  className="btn btn-small btn-outline"
                  onClick={async () => {
                    if (!activeVolunteer) return
                    await assignVolunteerToRequest(c.requestId, activeVolunteer.id)
                    notify(`${activeVolunteer.name} accepted pickup for ${c.foodName}`)
                  }}
                >
                  Accept Task
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function DonationModal({
  close,
  save,
}: {
  close: () => void
  save: (input: {
    establishmentName: string
    establishmentType: EstablishmentType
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
    preparationTime: string
    safeConsumptionDeadline: string
    storageConditions: string
    notes?: string
    imageUrl?: string
  }) => Promise<void>
}) {
  const defaultDeadline = new Date(Date.now() + 4 * 3600_000).toISOString().slice(0, 16)
  const defaultPrep = new Date(Date.now() - 45 * 60_000).toISOString().slice(0, 16)
  const [form, setForm] = useState({
    establishmentName: 'Green Spoon Restaurant',
    establishmentType: 'Restaurant' as EstablishmentType,
    title: '',
    description: '',
    category: 'Cooked meals',
    type: 'Vegetarian' as 'Vegetarian' | 'Non-Vegetarian' | 'Vegan',
    quantity: '',
    unit: 'kg' as 'kg' | 'servings' | 'packets',
    servings: '',
    prepTime: defaultPrep,
    expiry: defaultDeadline,
    address: '',
    city: 'Bengaluru',
    storage: 'Room temperature',
    location: [12.9716, 77.5946] as [number, number],
  })

  const valid = Boolean(
    form.establishmentName.trim() &&
      form.title.trim() &&
      Number(form.quantity) > 0 &&
      form.expiry &&
      new Date(form.expiry).getTime() > Date.now() &&
      form.address.trim() &&
      form.city.trim(),
  )

  const update = (key: string, value: string) => setForm(current => ({ ...current, [key]: value }))

  const publish = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!valid) return
    const categoryImage = fallbackDonations.find(item => item.category === form.category)?.image || fallbackDonations[0].image
    await save({
      establishmentName: form.establishmentName.trim(),
      establishmentType: form.establishmentType,
      foodName: form.title.trim(),
      foodCategory: form.category,
      foodType: form.type,
      availableQuantity: Number(form.quantity),
      quantityUnit: form.unit,
      servings: Number(form.servings) || undefined,
      pickupLocation: form.address.trim(),
      city: form.city.trim(),
      latitude: form.location[0],
      longitude: form.location[1],
      preparationTime: new Date(form.prepTime).toISOString(),
      safeConsumptionDeadline: new Date(form.expiry).toISOString(),
      storageConditions: form.storage,
      notes: form.description.trim() || undefined,
      imageUrl: categoryImage,
    })
  }

  return (
    <div className="modal-backdrop" onMouseDown={close}>
      <div className="modal donation-modal" onMouseDown={e => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span>New listing</span>
            <h2>Create a food donation</h2>
            <p>Publishes immediately to the Central Food Rescue Control Centre.</p>
          </div>
          <button onClick={close}>
            <X />
          </button>
        </div>
        <form onSubmit={publish}>
          <div className="form-section-label">ESTABLISHMENT & FOOD DETAILS</div>
          <div className="form-grid">
            <label>
              Establishment name
              <input
                required
                value={form.establishmentName}
                onChange={e => update('establishmentName', e.target.value)}
                placeholder="Restaurant / Hotel / Bakery"
              />
            </label>
            <label>
              Establishment type
              <select value={form.establishmentType} onChange={e => update('establishmentType', e.target.value)}>
                <option>Restaurant</option>
                <option>Hotel</option>
                <option>Bakery</option>
                <option>Marriage Hall</option>
                <option>Supermarket</option>
                <option>Catering / Event</option>
              </select>
            </label>
            <label>
              Food title
              <input
                required
                value={form.title}
                onChange={e => update('title', e.target.value)}
                placeholder="e.g. Fresh vegetarian meals"
              />
            </label>
            <label>
              Category
              <select value={form.category} onChange={e => update('category', e.target.value)}>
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
              Food type
              <select value={form.type} onChange={e => update('type', e.target.value)}>
                <option>Vegetarian</option>
                <option>Non-Vegetarian</option>
                <option>Vegan</option>
              </select>
            </label>
            <label>
              Quantity
              <input
                required
                type="number"
                min="1"
                value={form.quantity}
                onChange={e => update('quantity', e.target.value)}
                placeholder="24"
              />
            </label>
            <label>
              Unit
              <select value={form.unit} onChange={e => update('unit', e.target.value)}>
                <option>kg</option>
                <option>servings</option>
                <option>packets</option>
              </select>
            </label>
            <label>
              Estimated servings
              <input
                type="number"
                min="0"
                value={form.servings}
                onChange={e => update('servings', e.target.value)}
                placeholder="80"
              />
            </label>
            <label>
              Preparation time
              <input type="datetime-local" value={form.prepTime} onChange={e => update('prepTime', e.target.value)} />
            </label>
            <label>
              Safe consumption deadline
              <input
                required
                type="datetime-local"
                min={new Date().toISOString().slice(0, 16)}
                value={form.expiry}
                onChange={e => update('expiry', e.target.value)}
              />
            </label>
            <label>
              Storage requirement
              <select value={form.storage} onChange={e => update('storage', e.target.value)}>
                <option>Room temperature</option>
                <option>Keep refrigerated</option>
                <option>Keep frozen</option>
                <option>Insulated transport</option>
                <option>Hot food warmer</option>
              </select>
            </label>
          </div>
          <label>
            Food notes
            <textarea
              value={form.description}
              onChange={e => update('description', e.target.value)}
              placeholder="Describe freshness, packaging, allergens, or other helpful details."
            />
          </label>
          <div className="form-section-label location-form-label">PICKUP LOCATION</div>
          <div className="form-grid">
            <label>
              Street address
              <input
                required
                value={form.address}
                onChange={e => update('address', e.target.value)}
                placeholder="Building, street, and area"
              />
            </label>
            <label>
              City
              <input required value={form.city} onChange={e => update('city', e.target.value)} placeholder="City" />
            </label>
          </div>
          <div className="picker-heading">
            <span>
              <MapPin size={15} /> Pin the exact collection point
            </span>
            <small>
              {form.location[0].toFixed(5)}, {form.location[1].toFixed(5)}
            </small>
          </div>
          <div className="location-picker-map">
            <MapContainer center={form.location} zoom={13} scrollWheelZoom={false}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <LocationPicker
                position={form.location}
                onChange={location => setForm(current => ({ ...current, location }))}
              />
            </MapContainer>
          </div>
          <p className="map-hint">
            Click the map to move the pickup pin. The address and pin help volunteers and the Control Centre dispatch efficiently.
          </p>
          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={close}>
              Cancel
            </button>
            <button className="btn btn-primary" disabled={!valid}>
              Publish Donation
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function AuthPage({ register = false }: { register?: boolean }) {
  const [role, setRole] = useState<Role>('donor')
  const navigate = useNavigate()
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    navigate(`/${role}`)
  }
  return (
    <div className="auth-page">
      <Link className="brand auth-brand" to="/">
        <span className="brand-mark">
          <Sprout size={22} />
        </span>
        <span>FoodBridge</span>
      </Link>
      <div className="auth-card">
        <div className="auth-heading">
          <span>{register ? 'Create your account' : 'Welcome back'}</span>
          <h1>{register ? 'Join the food rescue movement' : 'Sign in to FoodBridge'}</h1>
        </div>
        <form onSubmit={submit}>
          {register && (
            <div className="form-grid">
              <label>
                Full name
                <input required placeholder="Your name" />
              </label>
              <label>
                Phone number
                <input required placeholder="+91 98765 43210" />
              </label>
            </div>
          )}
          <label>
            Email address
            <input type="email" required placeholder="name@organization.com" />
          </label>
          <label>
            Password
            <input type="password" required minLength={6} placeholder="Minimum 6 characters" />
          </label>
          {register && (
            <>
              <label>
                Organization name
                <input placeholder="Optional organization name" />
              </label>
              <label>
                Account type
                <div className="role-picker">
                  {(['donor', 'ngo', 'volunteer', 'admin'] as Role[]).map(r => (
                    <button type="button" className={role === r ? 'active' : ''} onClick={() => setRole(r)} key={r}>
                      <span>
                        {r === 'donor' ? (
                          <Utensils />
                        ) : r === 'ngo' ? (
                          <Building2 />
                        ) : r === 'volunteer' ? (
                          <Bike />
                        ) : (
                          <ShieldCheck />
                        )}
                      </span>
                      {roleNames[r]}
                    </button>
                  ))}
                </div>
              </label>
            </>
          )}
          {!register && (
            <label>
              Demo role
              <div className="role-picker">
                {(['donor', 'ngo', 'volunteer', 'admin'] as Role[]).map(r => (
                  <button type="button" className={role === r ? 'active' : ''} onClick={() => setRole(r)} key={r}>
                    <span>
                      {r === 'donor' ? (
                        <Utensils />
                      ) : r === 'ngo' ? (
                        <Building2 />
                      ) : r === 'volunteer' ? (
                        <Bike />
                      ) : (
                        <ShieldCheck />
                      )}
                    </span>
                    {roleNames[r]}
                  </button>
                ))}
              </div>
            </label>
          )}
          <button className="btn btn-primary auth-submit">
            {register ? 'Create Account' : 'Sign In'} <ArrowRight size={17} />
          </button>
        </form>
        <p className="auth-switch">
          {register ? 'Already have an account?' : 'New to FoodBridge?'}{' '}
          <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create account'}</Link>
        </p>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <RescueProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/available" element={<Available />} />
        <Route path="/impact" element={<Impact />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage register />} />
        <Route path="/donor" element={<Dashboard role="donor" />} />
        <Route path="/ngo" element={<Dashboard role="ngo" />} />
        <Route path="/volunteer" element={<Dashboard role="volunteer" />} />
        <Route path="/admin" element={<Dashboard role="admin" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </RescueProvider>
  )
}
