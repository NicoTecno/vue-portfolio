import { createPinia, defineStore, type Pinia } from 'pinia'
import { createApp, nextTick, ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { config } from '@/core/config'
import { createMemoryStorage } from '@/core/storage'
import { useSettingsStore } from '@/features/settings'
import { createPersistPlugin } from './persist'

const KEY = 'test:demo'

const useDemoStore = defineStore(
  'persist-demo',
  () => {
    const theme = ref('light')
    const volatile = ref('valor inicial')
    return { theme, volatile }
  },
  { persist: { key: KEY, pick: ['theme'] } },
)

const useWholeStore = defineStore(
  'persist-whole',
  () => {
    const count = ref(1)
    const label = ref('uno')
    return { count, label }
  },
  { persist: { key: 'test:whole' } },
)

const useTransientStore = defineStore('persist-transient', () => {
  const count = ref(0)
  return { count }
})

/** Un Pinia «instalado»: sus plugins solo se aplican cuando una app lo usa. */
function installPinia(storage: Storage): Pinia {
  const pinia = createPinia()
  pinia.use(createPersistPlugin({ storage }))
  createApp({ render: () => null }).use(pinia)
  return pinia
}

const readJson = (storage: Storage, key: string): unknown =>
  JSON.parse(storage.getItem(key) ?? 'null')

describe('createPersistPlugin', () => {
  it('hidrata el store con lo que había guardado', () => {
    const storage = createMemoryStorage()
    storage.setItem(KEY, JSON.stringify({ theme: 'dark' }))

    const store = useDemoStore(installPinia(storage))

    expect(store.theme).toBe('dark')
  })

  it('guarda ante cada cambio, y solo las claves de `pick`', async () => {
    const storage = createMemoryStorage()
    const store = useDemoStore(installPinia(storage))

    store.theme = 'dark'
    store.volatile = 'cambió'
    await nextTick()

    expect(readJson(storage, KEY)).toEqual({ theme: 'dark' })
  })

  it('sin `pick` guarda todo el state', async () => {
    const storage = createMemoryStorage()
    const store = useWholeStore(installPinia(storage))

    store.count = 5
    await nextTick()

    expect(readJson(storage, 'test:whole')).toEqual({ count: 5, label: 'uno' })
  })

  it('lo guardado sobrevive a una «recarga» (otro Pinia sobre el mismo storage)', async () => {
    const storage = createMemoryStorage()
    const before = useDemoStore(installPinia(storage))
    before.theme = 'dark'
    before.volatile = 'esto no se persiste'
    await nextTick()

    const after = useDemoStore(installPinia(storage))

    expect(after.theme).toBe('dark')
    expect(after.volatile).toBe('valor inicial')
  })

  it('no hidrata claves que están fuera de `pick`, aunque figuren en el storage', () => {
    const storage = createMemoryStorage()
    storage.setItem(KEY, JSON.stringify({ theme: 'dark', volatile: 'manipulado' }))

    const store = useDemoStore(installPinia(storage))

    expect(store.theme).toBe('dark')
    expect(store.volatile).toBe('valor inicial')
  })

  it('ignora un JSON corrupto y arranca con los valores por defecto', () => {
    const storage = createMemoryStorage()
    storage.setItem(KEY, '{esto no es json')

    const store = useDemoStore(installPinia(storage))

    expect(store.theme).toBe('light')
  })

  it.each(['"dark"', '["dark"]', '42', 'null'])(
    'ignora un valor guardado que no es un objeto (%s)',
    (raw) => {
      const storage = createMemoryStorage()
      storage.setItem(KEY, raw)

      const store = useDemoStore(installPinia(storage))

      expect(store.theme).toBe('light')
    },
  )

  it('un store sin `persist` no escribe nada', async () => {
    const storage = createMemoryStorage()
    const store = useTransientStore(installPinia(storage))

    store.count = 3
    await nextTick()

    expect(storage.length).toBe(0)
  })
})

describe('persistencia del store de ajustes', () => {
  it('el tema elegido se guarda bajo la clave de la app y se recupera', async () => {
    const storage = createMemoryStorage()
    const settings = useSettingsStore(installPinia(storage))

    settings.setTheme('dark')
    await nextTick()

    expect(readJson(storage, config.storageKeys.ui)).toEqual({ theme: 'dark' })
    expect(useSettingsStore(installPinia(storage)).theme).toBe('dark')
  })
})
