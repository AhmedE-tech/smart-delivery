// Simple localStorage-based store (no Supabase needed to start — works offline)
import { Package, Batch } from './types'

const BATCHES_KEY = 'smart_delivery_batches'
const SETTINGS_KEY = 'smart_delivery_settings'

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9)
}

// Batches
export function getBatches(): Batch[] {
  const raw = localStorage.getItem(BATCHES_KEY)
  return raw ? JSON.parse(raw) : []
}

export function saveBatches(batches: Batch[]) {
  localStorage.setItem(BATCHES_KEY, JSON.stringify(batches))
}

export function getActiveBatch(): Batch | null {
  const batches = getBatches()
  return batches.find(b => b.status === 'active') || null
}

export function createBatch(city: string): Batch {
  const batch: Batch = {
    id: generateId(),
    createdAt: new Date().toISOString(),
    city,
    status: 'active',
    startLat: null,
    startLng: null,
    packages: [],
  }
  const batches = getBatches()
  saveBatches([batch, ...batches])
  return batch
}

export function updateBatch(batch: Batch) {
  const batches = getBatches()
  const idx = batches.findIndex(b => b.id === batch.id)
  if (idx >= 0) {
    batches[idx] = batch
    saveBatches(batches)
  }
}

export function addPackageToBatch(batchId: string, pkg: Package) {
  const batches = getBatches()
  const batch = batches.find(b => b.id === batchId)
  if (batch) {
    batch.packages.push(pkg)
    saveBatches(batches)
  }
}

export function updatePackageInBatch(batchId: string, pkg: Package) {
  const batches = getBatches()
  const batch = batches.find(b => b.id === batchId)
  if (batch) {
    const idx = batch.packages.findIndex(p => p.id === pkg.id)
    if (idx >= 0) {
      batch.packages[idx] = pkg
      saveBatches(batches)
    }
  }
}

export function deletePackageFromBatch(batchId: string, pkgId: string) {
  const batches = getBatches()
  const batch = batches.find(b => b.id === batchId)
  if (batch) {
    batch.packages = batch.packages.filter(p => p.id !== pkgId)
    saveBatches(batches)
  }
}

// Settings
export interface AppSettings {
  googleMapsApiKey: string
}

export function getSettings(): AppSettings {
  const raw = localStorage.getItem(SETTINGS_KEY)
  return raw ? JSON.parse(raw) : { googleMapsApiKey: '' }
}

export function saveSettings(settings: AppSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}
