import { createRouter, createWebHistory } from 'vue-router'
import { applyRouteSeo } from '@/seo/head'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: (to, from, savedPosition) => savedPosition || { top: 0 },
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
      meta: { seoKey: 'home' },
    },
    {
      path: '/split',
      name: 'split',
      component: () => import('@/views/SplitView.vue'),
      meta: { seoKey: 'split' },
    },
    {
      path: '/merge',
      name: 'merge',
      component: () => import('@/views/MergeView.vue'),
      meta: { seoKey: 'merge' },
    },
    {
      path: '/organize',
      name: 'organize',
      component: () => import('@/views/OrganizeView.vue'),
      meta: { seoKey: 'organize' },
    },
    {
      path: '/images-to-pdf',
      name: 'images-to-pdf',
      component: () => import('@/views/ImagesToPdfView.vue'),
      meta: { seoKey: 'images-to-pdf' },
    },
    {
      path: '/watermark',
      name: 'watermark',
      component: () => import('@/views/WatermarkView.vue'),
      meta: { seoKey: 'watermark' },
    },
    {
      path: '/compress',
      name: 'compress',
      component: () => import('@/views/CompressView.vue'),
      meta: { seoKey: 'compress' },
    },
    {
      path: '/pdf-to-image',
      name: 'pdf-to-image',
      component: () => import('@/views/PdfToImageView.vue'),
      meta: { seoKey: 'pdf-to-image' },
    },
    {
      path: '/page-numbers',
      name: 'page-numbers',
      component: () => import('@/views/PageNumbersView.vue'),
      meta: { seoKey: 'page-numbers' },
    },
    {
      path: '/extract-text',
      name: 'extract-text',
      component: () => import('@/views/ExtractTextView.vue'),
      meta: { seoKey: 'extract-text' },
    },
    {
      path: '/metadata',
      name: 'metadata',
      component: () => import('@/views/MetadataView.vue'),
      meta: { seoKey: 'metadata' },
    },
    {
      path: '/sign',
      name: 'sign',
      component: () => import('@/views/SignView.vue'),
      meta: { seoKey: 'sign' },
    },
    {
      path: '/crop',
      name: 'crop',
      component: () => import('@/views/CropView.vue'),
      meta: { seoKey: 'crop' },
    },
    {
      path: '/resize',
      name: 'resize',
      component: () => import('@/views/ResizeView.vue'),
      meta: { seoKey: 'resize' },
    },
    {
      path: '/forms',
      name: 'forms',
      component: () => import('@/views/FormView.vue'),
      meta: { seoKey: 'forms' },
    },
    {
      path: '/nup',
      name: 'nup',
      component: () => import('@/views/NupView.vue'),
      meta: { seoKey: 'nup' },
    },
    {
      path: '/redact',
      name: 'redact',
      component: () => import('@/views/RedactView.vue'),
      meta: { seoKey: 'redact' },
    },
    {
      path: '/unlock',
      name: 'unlock',
      component: () => import('@/views/UnlockView.vue'),
      meta: { seoKey: 'unlock' },
    },
    {
      path: '/compare',
      name: 'compare',
      component: () => import('@/views/CompareView.vue'),
      meta: { seoKey: 'compare' },
    },
    {
      path: '/privacy',
      name: 'privacy',
      component: () => import('@/views/PrivacyView.vue'),
      meta: { seoKey: 'privacy' },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundView.vue'),
      meta: { seoKey: 'not-found' },
    },
  ],
})

router.afterEach((to) => {
  applyRouteSeo(to.meta.seoKey || 'home')
})

export default router
