export type Role = 'donor' | 'ngo' | 'volunteer' | 'admin'

export interface Donation {
  id: number
  title: string
  donor: string
  category: string
  type: string
  quantity: string
  servings: number
  distance: string
  expiry: string
  city: string
  address: string
  latitude: number
  longitude: number
  description?: string
  storage?: string
  status: string
  urgency: string
  image: string
}

export const donations: Donation[] = [
  { id: 1, title: 'Fresh Vegetarian Meals', donor: 'Green Spoon Restaurant', category: 'Cooked meals', type: 'Vegetarian', quantity: '24 kg', servings: 80, distance: '1.8 km', expiry: 'Today, 8:30 PM', city: 'Bengaluru', address: '12, 1st Cross, Indiranagar', latitude: 12.9784, longitude: 77.6408, description: 'Freshly prepared, individually packed lunch portions.', storage: 'Keep refrigerated', status: 'Available', urgency: 'high', image: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85' },
  { id: 2, title: 'Artisan Bread & Pastries', donor: 'The Daily Crumb', category: 'Bakery', type: 'Vegetarian', quantity: '35 packets', servings: 105, distance: '3.2 km', expiry: 'Tomorrow, 10:00 AM', city: 'Bengaluru', address: '44, 100 Feet Road, Indiranagar', latitude: 12.9719, longitude: 77.6412, description: 'A mix of same-day breads and assorted pastries.', storage: 'Room temperature', status: 'Available', urgency: 'medium', image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=85' },
  { id: 3, title: 'Fresh Fruit Assortment', donor: 'FreshMart Superstore', category: 'Fruits', type: 'Vegan', quantity: '18 kg', servings: 60, distance: '4.6 km', expiry: 'Tomorrow, 6:00 PM', city: 'Bengaluru', address: '88, CMH Road, Indiranagar', latitude: 12.9781, longitude: 77.6387, description: 'Seasonal fruit suitable for snack packs.', storage: 'Keep refrigerated', status: 'Available', urgency: 'medium', image: 'https://images.unsplash.com/photo-1619566636858-adf3ef4640b1?auto=format&fit=crop&w=900&q=85' },
  { id: 4, title: 'Vegetable Grocery Boxes', donor: 'Namma Organic', category: 'Groceries', type: 'Vegan', quantity: '42 kg', servings: 140, distance: '5.1 km', expiry: 'In 2 days', city: 'Bengaluru', address: '21, 12th Main Road, HAL 2nd Stage', latitude: 12.9698, longitude: 77.6474, description: 'Clean, sorted seasonal vegetables packed in reusable crates.', storage: 'Room temperature', status: 'Available', urgency: 'low', image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=85' },
]

export const chartData = [
  { month: 'Jan', donations: 38, meals: 920 },
  { month: 'Feb', donations: 52, meals: 1280 },
  { month: 'Mar', donations: 48, meals: 1150 },
  { month: 'Apr', donations: 71, meals: 1740 },
  { month: 'May', donations: 64, meals: 1580 },
  { month: 'Jun', donations: 88, meals: 2160 },
]
