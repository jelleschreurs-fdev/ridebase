// Drie fietsen zoals in de demo: tijdrit (binnen), aero (niet gebruikt), race (buiten, met Garmin-koppeling).
export const types = [
  { id: 'chain', label: 'Ketting', counts: 'all', limit_km: 3000, limit_months: null },
  { id: 'tire_rear', label: 'Achterband', counts: 'outdoor', limit_km: 4000, limit_months: 36 },
  { id: 'tire_front', label: 'Voorband', counts: 'outdoor', limit_km: 5000, limit_months: 36 },
  { id: 'cassette', label: 'Cassette', counts: 'outdoor', limit_km: 12000, limit_months: null },
  { id: 'brake_pads', label: 'Remblokken', counts: 'outdoor', limit_km: 2500, limit_months: null },
]
const comp = (id, part, name, extra = {}) => ({ id, part, name, installed: '2026-07-01', retired: null, counts: 'all', limit_km: 3000, limit_months: null, start_km: 0, ...extra })
export const bikes = [
  { id: 'tt', name: 'Tijdritfiets', indoor: true, outdoor: false, components: [comp('tt-chain', 'chain', '12-speed, gewaxt')],
    look: { type: 'tt', frame_style: 'beam', stays: 'none', cockpit: 'tt', frame: '#2A2C33', accent: '#E8402F', brakes: 'disc', wheel_front: 'mid', wheel_rear: 'disc', accent_parts: ['decal', 'fork'] } },
  { id: 'aero', name: 'Aero racefiets', indoor: false, outdoor: false, components: [],
    look: { type: 'aero', stays: 'dropped', cockpit: 'drop', frame: '#1C1F26', accent: '#F2D21B', tape: '#E8C81E', brakes: 'rim', wheel_front: 'deep', wheel_rear: 'deep', rim_decal: '#FFFFFF', accent_parts: ['decal'] } },
  { id: 'road', name: 'Racefiets', indoor: false, outdoor: true, garmin_uuid: 'g-road', components: [
    comp('road-chain', 'chain', '12-speed', { limit_km: 150 }),
    comp('road-tire', 'tire_rear', '28 mm 4-season', { counts: 'outdoor', limit_km: 4000 }),
    comp('road-old', 'chain', 'oude ketting', { retired: '2026-06-30', installed: '2026-01-01' }),
  ], look: { type: 'road', stays: 'high', cockpit: 'drop', frame: '#E9ECF2', accent: '#5B3FD0', brakes: 'disc', wheel_front: 'shallow', wheel_rear: 'shallow', accent_parts: ['seatpost'] } },
]
export const gear = {
  types, bikes,
  stats: {
    'tt-chain': { km: 73, km_indoor: 73, km_outdoor: 0, km_wet: 0, wear_km: 73, pct: 0.02, status: 'ok', eta: '2027-09-22', age_days: 26, rides: 6 },
    'road-chain': { km: 177, km_indoor: 0, km_outdoor: 177, km_wet: 103, wear_km: 280, pct: 1.87, status: 'due', eta: null, age_days: 90, rides: 7 },
    'road-tire': { km: 177, km_indoor: 0, km_outdoor: 177, km_wet: 103, wear_km: 177, pct: 0.04, status: 'soon', eta: '2026-12-01', age_days: 90, rides: 7 },
    'road-old': { km: 2900, km_wet: 1200, status: 'retired' },
  },
  bike_stats: {},
  rides: { 'g:12': { bike: 'road', by: 'garmin', weather: { temp_c: 8, wet: true, desc: 'Light Rain' } } },
}
