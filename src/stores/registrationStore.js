import { reactive } from 'vue'

// REQ: FA-09 Daten fuer Weiterleitung zur Bestaetigungsseite vorhalten; FA-10 vollstaendige Registrierungsdaten speichern; QA-07 unveraenderte Datenausgabe vorbereiten; QA-10 gekapselte Persistenzlogik
const STORAGE_KEY = 'kleiderspendenportal:last-registration'

function loadRegistration() {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function persistRegistration(data) {
  // Der Speicher kann gesperrt oder voll sein. Die Registrierung bleibt dann bis zum Neuladen im Arbeitsspeicher.
  try {
    // Zuerst entfernen, damit bei einem Fehler kein aelterer Stand zurueckbleibt.
    window.sessionStorage.removeItem(STORAGE_KEY)
    if (data) {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    }
  } catch {
    // Bewusst ohne Meldung: Die Bestaetigungsseite funktioniert auch ohne Speicher.
  }
}

const state = reactive({
  lastRegistration: loadRegistration(),
})

export function useRegistrationStore() {
  return {
    state,
    saveRegistration(payload) {
      state.lastRegistration = payload
      persistRegistration(payload)
    },
    clearRegistration() {
      state.lastRegistration = null
      persistRegistration(null)
    },
  }
}
