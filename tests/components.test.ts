import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ProductThumb from '../src/components/ProductThumb.vue'
import QtyStepper from '../src/components/QtyStepper.vue'
import StatusChip from '../src/components/StatusChip.vue'

describe('components', () => {
  it('StatusChip shows the Indonesian label and tone', () => {
    const w = mount(StatusChip, { props: { status: 'SHIPPED' } })
    expect(w.text()).toBe('Dikirim')
    expect(w.classes()).toContain('tone-primary')
  })

  it('QtyStepper clamps to min and max', async () => {
    const w = mount(QtyStepper, { props: { modelValue: 1, max: 2 } })
    const [minus, plus] = w.findAll('button')
    expect(minus!.attributes('disabled')).toBeDefined()
    await plus!.trigger('click')
    expect(w.emitted('update:modelValue')?.[0]).toEqual([2])
    await w.setProps({ modelValue: 2 })
    expect(plus!.attributes('disabled')).toBeDefined()
  })

  it('ProductThumb uses up to two initials', () => {
    expect(mount(ProductThumb, { props: { name: 'Kopi Gayo Arabika' } }).text()).toBe('KG')
    expect(mount(ProductThumb, { props: { name: 'sambal' } }).text()).toBe('S')
  })
})
