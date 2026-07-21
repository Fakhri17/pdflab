import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/split' },
    {
      path: '/split',
      name: 'split',
      component: () => import('@/views/SplitView.vue'),
      meta: { title: 'Split PDF' },
    },
    { path: '/:pathMatch(.*)*', redirect: '/split' },
  ],
})

export default router
