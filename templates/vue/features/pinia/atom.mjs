export default {
  id: 'vue:pinia',
  main: {
    imports: ["import { createPinia } from 'pinia'"],
    appSetup: ['const store = createPinia()'],
    appUses: ['app.use(store)'],
  },
}
