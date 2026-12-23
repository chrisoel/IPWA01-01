import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

import App from '../src/App.vue'
import router from '../src/router'
import { useRegistrationStore } from '../src/stores/registrationStore'

let wrapper

async function openApp(path) {
  await router.push(path)
  wrapper = mount(App, { global: { plugins: [router] } })
  await flushPromises()
}

async function clickLink(text) {
  const link = wrapper.findAll('a').find((item) => item.text() === text)
  await link.trigger('click')
  await flushPromises()
}

function pageHeading() {
  return wrapper.get('main h1').text()
}

describe('App with router', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    useRegistrationStore().clearRegistration()
  })

  afterEach(() => {
    wrapper?.unmount()
    vi.restoreAllMocks()
  })

  // REQ: FA-03, FA-04, FA-09, QA-03
  it.each([
    ['/', 'Kleiderspenden erfassen', 'Registrierung'],
    ['/bestaetigung', 'Noch keine Registrierung vorhanden', 'Bestätigung'],
    ['/impressum', 'Impressum', 'Impressum'],
    ['/datenschutz', 'Datenschutz', 'Datenschutz'],
  ])(
    'shows the page for %s between header and footer',
    async (path, heading, title) => {
      await openApp(path)

      expect(router.currentRoute.value.path).toBe(path)
      expect(pageHeading()).toBe(heading)
      expect(document.title).toBe(`${title} | Kleiderspendenportal`)
      expect(wrapper.find('header nav').exists()).toBe(true)
      expect(wrapper.find('footer nav').exists()).toBe(true)
    },
  )

  // REQ: QA-03
  it.each(['/gibt-es-nicht', '/impressum/unterseite'])(
    'redirects the unknown path %s to the registration page',
    async (path) => {
      await openApp(path)

      expect(router.currentRoute.value.fullPath).toBe('/')
      expect(pageHeading()).toBe('Kleiderspenden erfassen')
      expect(document.title).toBe('Registrierung | Kleiderspendenportal')
    },
  )

  // REQ: QA-03
  it('uses the portal name as title for routes without their own title', async () => {
    const removeRoute = router.addRoute({
      path: '/ohne-titel',
      component: { template: '<h1>Ohne Titel</h1>' },
    })

    await router.push('/ohne-titel')

    expect(document.title).toBe('Kleiderspendenportal')
    removeRoute()
  })

  // REQ: QA-03
  it('navigates through header and footer links and scrolls to the top', async () => {
    await openApp('/')
    window.scrollTo.mockClear()

    await clickLink('Impressum')
    expect(pageHeading()).toBe('Impressum')
    expect(window.scrollTo).toHaveBeenCalledWith(
      expect.objectContaining({ top: 0 }),
    )

    await clickLink('Datenschutz')
    expect(pageHeading()).toBe('Datenschutz')

    await clickLink('Bestätigung')
    expect(pageHeading()).toBe('Noch keine Registrierung vorhanden')

    await clickLink('Zur Registrierungsseite')
    expect(pageHeading()).toBe('Kleiderspenden erfassen')
  })

  // REQ: FA-04, QA-02
  it('shows the office address and the steps on the registration page', async () => {
    await openApp('/')

    expect(wrapper.get('aside').text()).toContain(
      'Geschäftsstelle, Musterstraße 1, 10115 Berlin',
    )
    expect(wrapper.findAll('.summary-pill').map((step) => step.text())).toEqual(
      [
        '🧭 Übergabeweg',
        '📍 Adresse (bei Abholung)',
        '👕 Spendenangaben',
        '✅ Bestätigung',
      ],
    )
  })

  // REQ: FA-04, FA-06, FA-09, FA-10, QA-07
  it('leads from the form to the confirmation and back after deleting the data', async () => {
    await openApp('/')

    await wrapper.get('button.delivery-method-card').trigger('click')
    await wrapper.get('#clothingType').setValue('Winterjacken')
    await wrapper.get('#crisisArea').setValue('Ukraine')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('confirmation')
    expect(pageHeading()).toBe('Registrierung erfolgreich abgeschlossen')
    expect(wrapper.get('dl').text()).toContain('Winterjacken')
    expect(wrapper.get('dl').text()).toContain('Ukraine')

    await wrapper.get('main button').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('registration')
    expect(useRegistrationStore().state.lastRegistration).toBeNull()
    // Der Router legt dort selbst seine Scrollposition ab, deshalb nur den eigenen Eintrag pruefen.
    expect(
      window.sessionStorage.getItem('kleiderspendenportal:last-registration'),
    ).toBeNull()
  })
})
