import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'

describe('application start', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  // REQ: RB-05
  it('mounts the app with the router into the #app element', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    document.body.innerHTML = '<div id="app"></div>'

    await import('../src/main')
    await flushPromises()

    const app = document.querySelector('#app')
    expect(app.querySelector('header')).not.toBeNull()
    expect(app.querySelector('main h1').textContent).toBe(
      'Kleiderspenden erfassen',
    )
    expect(app.querySelector('footer')).not.toBeNull()
  })
})
