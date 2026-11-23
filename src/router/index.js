import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: (to, from, savedPosition) => savedPosition || { top: 0 },
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
      meta: { title: 'PDFLAB' },
    },
    {
      path: '/split',
      name: 'split',
      component: () => import('@/views/SplitView.vue'),
      meta: { title: 'Split PDF' },
    },
    {
      path: '/merge',
      name: 'merge',
      component: () => import('@/views/MergeView.vue'),
      meta: { title: 'Merge PDF' },
    },
    {
      path: '/organize',
      name: 'organize',
      component: () => import('@/views/OrganizeView.vue'),
      meta: { title: 'Organize PDF' },
    },
    {
      path: '/images-to-pdf',
      name: 'images-to-pdf',
      component: () => import('@/views/ImagesToPdfView.vue'),
      meta: { title: 'Images to PDF' },
    },
    {
      path: '/watermark',
      name: 'watermark',
      component: () => import('@/views/WatermarkView.vue'),
      meta: { title: 'Add Watermark' },
    },
    {
      path: '/compress',
      name: 'compress',
      component: () => import('@/views/CompressView.vue'),
      meta: { title: 'Compress PDF' },
    },
    { path: '/:pathMatch(.*)*', redirect: '/split' },
  ],
})

export default router
