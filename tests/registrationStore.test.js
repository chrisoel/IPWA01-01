import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const STORAGE_KEY = 'kleiderspendenportal:last-registration'

// Der Store liest den Session Storage beim Laden des Moduls. Jeder Test lädt
// ihn deshalb neu, so wie der Browser beim Neuladen der Seite.
async function loadStore() {
  vi.resetModules()
  const { useRegistrationStore } =
    await import('../src/stores/registrationStore')
  return useRegistrationStore()
}

// Direkt vom Objekt abgeleitet, weil das globale Storage je nach Node-Version
// nicht die Klasse von window.sessionStorage ist.
function storagePrototype() {
  return Object.getPrototypeOf(window.sessionStorage)
}

describe('registrationStore', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  // REQ: FA-09
  it('starts without a registration when nothing is stored', async () => {
    const { state } = await loadStore()

    expect(state.lastRegistration).toBeNull()
  })

  // REQ: FA-09, QA-07
  it('restores the last registration after a page reload', async () => {
    const registration = {
      clothingType: 'Schuhe',
      pickupAddress: { city: 'Berlin' },
    }
    const { saveRegistration } = await loadStore()
    saveRegistration(registration)

    const { state } = await loadStore()

    expect(state.lastRegistration).toEqual(registration)
  })

  // REQ: FA-09
  it('clears the registration in memory and in the session storage', async () => {
    const { state, saveRegistration, clearRegistration } = await loadStore()
    saveRegistration({ clothingType: 'Schuhe' })

    clearRegistration()

    expect(state.lastRegistration).toBeNull()
    expect(window.sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  // REQ: QA-06
  it('ignores damaged data in the session storage', async () => {
    window.sessionStorage.setItem(STORAGE_KEY, '{kein gültiges JSON')

    const { state } = await loadStore()

    expect(state.lastRegistration).toBeNull()
  })

  // REQ: QA-06
  it('starts without a registration when the session storage is blocked', async () => {
    window.sessionStorage.setItem(STORAGE_KEY, '{"clothingType":"Schuhe"}')
    vi.spyOn(storagePrototype(), 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    const { state } = await loadStore()

    expect(state.lastRegistration).toBeNull()
  })

  // REQ: FA-09, QA-06
  it('keeps the registration for the current page when storing fails', async () => {
    const { state, saveRegistration } = await loadStore()
    vi.spyOn(storagePrototype(), 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })

    expect(() => saveRegistration({ clothingType: 'Schuhe' })).not.toThrow()
    expect(state.lastRegistration).toEqual({ clothingType: 'Schuhe' })
  })

  // REQ: FA-09, QA-07
  it('does not bring back an older registration when storing fails', async () => {
    const { saveRegistration } = await loadStore()
    saveRegistration({ clothingType: 'Schuhe' })
    vi.spyOn(storagePrototype(), 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })

    saveRegistration({ clothingType: 'Winterjacken' })
    const { state } = await loadStore()

    expect(state.lastRegistration).toBeNull()
  })

  // REQ: QA-06
  it('clears the registration in memory when the session storage is blocked', async () => {
    const { state, saveRegistration, clearRegistration } = await loadStore()
    saveRegistration({ clothingType: 'Schuhe' })
    vi.spyOn(storagePrototype(), 'removeItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    expect(() => clearRegistration()).not.toThrow()
    expect(state.lastRegistration).toBeNull()
  })
})
