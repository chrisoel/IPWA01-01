import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import RegistrationForm from '../src/components/RegistrationForm.vue'
import { useRegistrationStore } from '../src/stores/registrationStore'

const pushMock = vi.fn()
const STORAGE_KEY = 'kleiderspendenportal:last-registration'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: pushMock,
  }),
}))

function getDeliveryButtons(wrapper) {
  return wrapper.findAll('button.delivery-method-card')
}

async function selectDeliveryMethod(wrapper, method) {
  const buttons = getDeliveryButtons(wrapper)
  const target = buttons.find(
    (button) =>
      button.attributes('aria-pressed') === 'false' &&
      button.text().includes(method),
  )
  await target.trigger('click')
}

async function fillPickupAddress(wrapper, values) {
  if (values.street !== undefined) {
    await wrapper.find('#pickupStreet').setValue(values.street)
  }
  if (values.houseNumber !== undefined) {
    await wrapper.find('#pickupHouseNumber').setValue(values.houseNumber)
  }
  if (values.postalCode !== undefined) {
    await wrapper.find('#pickupPostalCode').setValue(values.postalCode)
  }
  if (values.city !== undefined) {
    await wrapper.find('#pickupCity').setValue(values.city)
  }
}

// Direkt vom Objekt abgeleitet, weil das globale Storage je nach Node-Version
// nicht die Klasse von window.sessionStorage ist.
function storagePrototype() {
  return Object.getPrototypeOf(window.sessionStorage)
}

describe('RegistrationForm component flow', () => {
  beforeEach(() => {
    pushMock.mockReset()
    window.sessionStorage.clear()
    useRegistrationStore().clearRegistration()
  })

  // TEST-ID: T-AUTO-05
  // REQ: FA-04, FA-05, QA-02
  it('shows only delivery selection initially', () => {
    const wrapper = mount(RegistrationForm)

    expect(wrapper.text()).toContain('Übergabeweg wählen')
    expect(wrapper.find('#clothingType').exists()).toBe(false)
    expect(wrapper.find('#crisisArea').exists()).toBe(false)
    expect(wrapper.find('#pickupStreet').exists()).toBe(false)
    expect(wrapper.text()).toContain(
      'Bitte wählen Sie zuerst einen Übergabeweg',
    )
  })

  // TEST-ID: T-AUTO-08
  // REQ: FA-06, QA-02
  it('shows donation fields immediately for office handover', async () => {
    const wrapper = mount(RegistrationForm)

    await selectDeliveryMethod(wrapper, 'Geschäftsstelle')

    expect(wrapper.find('#pickupStreet').exists()).toBe(false)
    expect(wrapper.find('#clothingType').exists()).toBe(true)
    expect(wrapper.find('#crisisArea').exists()).toBe(true)
    expect(wrapper.text()).toContain('Registrierung abschließen')
  })

  // TEST-ID: T-AUTO-11
  // REQ: QA-02
  it('highlights visible required fields before user completes them', async () => {
    const wrapper = mount(RegistrationForm)

    await selectDeliveryMethod(wrapper, 'Geschäftsstelle')

    expect(wrapper.find('#clothingType').classes()).toContain(
      'is-pending-required',
    )
    expect(wrapper.find('#crisisArea').classes()).toContain(
      'is-pending-required',
    )
  })

  // TEST-ID: T-AUTO-16
  // REQ: FA-07, FA-08, QA-06
  it('requires valid pickup address before showing donation fields for pickup', async () => {
    const wrapper = mount(RegistrationForm)

    await selectDeliveryMethod(wrapper, 'Abholung')

    expect(wrapper.find('#pickupStreet').exists()).toBe(true)
    expect(wrapper.find('#clothingType').exists()).toBe(false)
    expect(wrapper.find('#crisisArea').exists()).toBe(false)

    await wrapper.find('#pickupStreet').setValue('Musterweg')
    await wrapper.find('#pickupHouseNumber').setValue('12')
    await wrapper.find('#pickupCity').setValue('Dortmund')
    await wrapper.find('#pickupPostalCode').setValue('44')

    expect(wrapper.find('#pickupPostalCode').classes()).toContain('is-invalid')
    expect(wrapper.find('#clothingType').exists()).toBe(false)
    expect(wrapper.find('#crisisArea').exists()).toBe(false)

    await wrapper.find('#pickupPostalCode').setValue('10999')

    expect(wrapper.find('#clothingType').exists()).toBe(true)
    expect(wrapper.find('#crisisArea').exists()).toBe(true)
    expect(wrapper.text()).toContain('Registrierung abschließen')
  })

  // TEST-ID: T-AUTO-15
  // REQ: FA-07, QA-02
  it('shows pending highlight on pickup address inputs before completion', async () => {
    const wrapper = mount(RegistrationForm)

    await selectDeliveryMethod(wrapper, 'Abholung')

    expect(wrapper.find('#pickupStreet').classes()).toContain(
      'is-pending-required',
    )
    expect(wrapper.find('#pickupHouseNumber').classes()).toContain(
      'is-pending-required',
    )
    expect(wrapper.find('#pickupPostalCode').classes()).toContain(
      'is-pending-required',
    )
    expect(wrapper.find('#pickupCity').classes()).toContain(
      'is-pending-required',
    )
  })

  // TEST-ID: T-AUTO-07
  // REQ: FA-05, QA-02, QA-06
  it('shows validation errors on submit when required fields are missing', async () => {
    const wrapper = mount(RegistrationForm)

    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.text()).toContain('Bitte wählen Sie einen Übergabeweg.')
    expect(pushMock).not.toHaveBeenCalled()
  })

  // TEST-ID: T-AUTO-12
  // REQ: FA-06, QA-02, QA-06
  it('shows and clears select field validation errors after correction', async () => {
    const wrapper = mount(RegistrationForm)

    await selectDeliveryMethod(wrapper, 'Geschäftsstelle')
    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.text()).toContain(
      'Bitte wählen Sie eine Art der Kleidung aus.',
    )
    expect(wrapper.text()).toContain('Bitte wählen Sie ein Krisengebiet aus.')
    expect(wrapper.find('#clothingType').classes()).toContain('is-invalid')
    expect(wrapper.find('#crisisArea').classes()).toContain('is-invalid')

    await wrapper.find('#clothingType').setValue('Winterjacken')
    await wrapper.find('#crisisArea').setValue('Ukraine')

    expect(wrapper.find('#clothingType').classes()).not.toContain('is-invalid')
    expect(wrapper.find('#crisisArea').classes()).not.toContain('is-invalid')
    expect(wrapper.find('#clothingType').classes()).not.toContain(
      'is-pending-required',
    )
    expect(wrapper.find('#crisisArea').classes()).not.toContain(
      'is-pending-required',
    )
  })

  // TEST-ID: T-AUTO-29
  // REQ: FA-08, QA-02, QA-06
  it('shows and clears pickup postal validation error after correction', async () => {
    const wrapper = mount(RegistrationForm)

    await selectDeliveryMethod(wrapper, 'Abholung')
    await fillPickupAddress(wrapper, {
      street: 'Musterweg',
      houseNumber: '12',
      postalCode: '44139',
      city: 'Dortmund',
    })
    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.text()).toContain('Abholung nicht möglich')
    expect(wrapper.find('#pickupPostalCode').classes()).toContain('is-invalid')
    expect(wrapper.find('#clothingType').exists()).toBe(false)

    await wrapper.find('#pickupPostalCode').setValue('10999')

    expect(wrapper.find('#pickupPostalCode').classes()).not.toContain(
      'is-invalid',
    )
    expect(wrapper.find('#clothingType').exists()).toBe(true)
    expect(wrapper.find('#crisisArea').exists()).toBe(true)
  })

  // TEST-ID: T-AUTO-21
  // REQ: FA-07, QA-06
  it('resets pickup address values when switching from pickup to office and back', async () => {
    const wrapper = mount(RegistrationForm)

    await selectDeliveryMethod(wrapper, 'Abholung')
    await fillPickupAddress(wrapper, {
      street: 'Musterweg',
      houseNumber: '12',
      postalCode: '10999',
      city: 'Berlin',
    })

    await selectDeliveryMethod(wrapper, 'Geschäftsstelle')
    expect(wrapper.find('#pickupStreet').exists()).toBe(false)

    await selectDeliveryMethod(wrapper, 'Abholung')
    expect(wrapper.find('#pickupStreet').element.value).toBe('')
    expect(wrapper.find('#pickupHouseNumber').element.value).toBe('')
    expect(wrapper.find('#pickupPostalCode').element.value).toBe('')
    expect(wrapper.find('#pickupCity').element.value).toBe('')
    expect(wrapper.find('#clothingType').exists()).toBe(false)
  })

  // TEST-ID: T-AUTO-13
  // REQ: FA-06, FA-09, FA-10, QA-07
  it('submits office flow successfully and navigates to confirmation', async () => {
    const wrapper = mount(RegistrationForm)

    await selectDeliveryMethod(wrapper, 'Geschäftsstelle')
    await wrapper.find('#clothingType').setValue('Winterjacken')
    await wrapper.find('#crisisArea').setValue('Ukraine')
    await wrapper.find('form').trigger('submit.prevent')

    expect(pushMock).toHaveBeenCalledWith({ name: 'confirmation' })

    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    expect(raw).toBeTruthy()
    const saved = JSON.parse(raw)
    expect(saved.deliveryMethod).toBe('office')
    expect(saved.pickupAddress).toBeNull()
    expect(saved.clothingType).toBe('Winterjacken')
    expect(saved.crisisArea).toBe('Ukraine')
  })

  // TEST-ID: T-AUTO-22
  // REQ: FA-07, FA-08, FA-09, FA-10, QA-07
  it('submits pickup flow successfully after address gate and saves normalized data', async () => {
    const wrapper = mount(RegistrationForm)

    await selectDeliveryMethod(wrapper, 'Abholung')
    await fillPickupAddress(wrapper, {
      street: ' Musterweg ',
      houseNumber: ' 12a ',
      postalCode: ' 10999 ',
      city: ' Berlin ',
    })

    await wrapper.find('#clothingType').setValue('Schuhe')
    await wrapper.find('#crisisArea').setValue('Syrien')
    await wrapper.find('form').trigger('submit.prevent')

    expect(pushMock).toHaveBeenCalledWith({ name: 'confirmation' })

    const saved = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY))
    expect(saved.deliveryMethod).toBe('pickup')
    expect(saved.pickupAddress).toEqual({
      street: 'Musterweg',
      houseNumber: '12a',
      postalCode: '10999',
      city: 'Berlin',
    })
    expect(saved.location).toBe('Musterweg 12a, 10999 Berlin')
  })

  // REQ: FA-07, QA-02, QA-06
  it('shows and clears an error for every empty pickup address field', async () => {
    const wrapper = mount(RegistrationForm)
    const fields = [
      ['#pickupStreet', 'Bitte geben Sie eine Straße ein.', 'Musterweg'],
      ['#pickupHouseNumber', 'Bitte geben Sie eine Hausnummer ein.', '12'],
      ['#pickupPostalCode', 'Bitte geben Sie eine Postleitzahl ein.', '10999'],
      ['#pickupCity', 'Bitte geben Sie einen Ort ein.', 'Berlin'],
    ]

    await selectDeliveryMethod(wrapper, 'Abholung')
    await wrapper.find('form').trigger('submit.prevent')

    for (const [selector, message, value] of fields) {
      const field = wrapper.get(selector)
      expect(field.classes()).toContain('is-invalid')
      expect(field.classes()).not.toContain('is-pending-required')
      expect(wrapper.text()).toContain(message)

      await field.setValue(value)

      expect(field.classes()).not.toContain('is-invalid')
      expect(wrapper.text()).not.toContain(message)
    }
    expect(pushMock).not.toHaveBeenCalled()
  })

  // REQ: FA-08, QA-02
  it('judges the postal area only once two digits have been entered', async () => {
    const wrapper = mount(RegistrationForm)
    await selectDeliveryMethod(wrapper, 'Abholung')
    const postalCode = wrapper.get('#pickupPostalCode')

    await postalCode.setValue('4')
    expect(postalCode.classes()).not.toContain('is-invalid')

    await postalCode.setValue('44')
    expect(postalCode.classes()).toContain('is-invalid')

    await postalCode.setValue('10')
    expect(postalCode.classes()).not.toContain('is-invalid')
  })

  // REQ: QA-06
  it('replaces the errors of the previous attempt on every submit', async () => {
    const wrapper = mount(RegistrationForm)
    await selectDeliveryMethod(wrapper, 'Abholung')
    await fillPickupAddress(wrapper, {
      street: 'Musterweg',
      houseNumber: '12',
      postalCode: '109',
      city: 'Berlin',
    })

    await wrapper.find('form').trigger('submit.prevent')
    expect(wrapper.findAll('.invalid-feedback')).toHaveLength(1)
    expect(wrapper.text()).toContain('genau 5 Ziffern')

    await wrapper.find('#pickupPostalCode').setValue('44139')
    await wrapper.find('form').trigger('submit.prevent')
    expect(wrapper.findAll('.invalid-feedback')).toHaveLength(1)
    expect(wrapper.text()).toContain('Abholung nicht möglich')
    expect(wrapper.text()).not.toContain('genau 5 Ziffern')
  })

  // REQ: FA-09, QA-06
  it('navigates to the confirmation even when the session storage is blocked', async () => {
    const setItem = vi
      .spyOn(storagePrototype(), 'setItem')
      .mockImplementation(() => {
        throw new DOMException('blocked', 'SecurityError')
      })
    const wrapper = mount(RegistrationForm)

    await selectDeliveryMethod(wrapper, 'Geschäftsstelle')
    await wrapper.find('#clothingType').setValue('Winterjacken')
    await wrapper.find('#crisisArea').setValue('Ukraine')
    await wrapper.find('form').trigger('submit.prevent')
    setItem.mockRestore()

    expect(pushMock).toHaveBeenCalledWith({ name: 'confirmation' })
  })

  // REQ: QA-05, QA-06
  it('links every error message with its field for screen readers', async () => {
    const wrapper = mount(RegistrationForm)
    await wrapper.find('form').trigger('submit.prevent')

    const deliveryGroup = wrapper.get('[role="group"]')
    expect(
      wrapper.get(`#${deliveryGroup.attributes('aria-describedby')}`).text(),
    ).toBe('Bitte wählen Sie einen Übergabeweg.')

    await selectDeliveryMethod(wrapper, 'Abholung')
    expect(deliveryGroup.attributes('aria-describedby')).toBeUndefined()
    await wrapper.find('form').trigger('submit.prevent')

    const street = wrapper.get('#pickupStreet')
    expect(street.attributes('aria-invalid')).toBe('true')
    expect(
      wrapper.get(`#${street.attributes('aria-describedby')}`).text(),
    ).toBe('Bitte geben Sie eine Straße ein.')

    await street.setValue('Musterweg')
    expect(street.attributes('aria-invalid')).toBeUndefined()
    expect(street.attributes('aria-describedby')).toBeUndefined()
  })
})
