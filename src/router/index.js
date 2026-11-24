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
    {
      path: '/pdf-to-image',
      name: 'pdf-to-image',
      component: () => import('@/views/PdfToImageView.vue'),
      meta: { title: 'PDF to Image' },
    },
    {
      path: '/page-numbers',
      name: 'page-numbers',
      component: () => import('@/views/PageNumbersView.vue'),
      meta: { title: 'Page Numbers' },
    },
    {
      path: '/extract-text',
      name: 'extract-text',
      component: () => import('@/views/ExtractTextView.vue'),
      meta: { title: 'Extract Text' },
    },
    {
      path: '/metadata',
      name: 'metadata',
      component: () => import('@/views/MetadataView.vue'),
      meta: { title: 'Edit Metadata' },
    },
    {
      path: '/sign',
      name: 'sign',
      component: () => import('@/views/SignView.vue'),
      meta: { title: 'Sign PDF' },
    },
    {
      path: '/crop',
      name: 'crop',
      component: () => import('@/views/CropView.vue'),
      meta: { title: 'Crop PDF' },
    },
    {
      path: '/resize',
      name: 'resize',
      component: () => import('@/views/ResizeView.vue'),
      meta: { title: 'Resize PDF' },
    },
    {
      path: '/forms',
      name: 'forms',
      component: () => import('@/views/FormView.vue'),
      meta: { title: 'Fill Form' },
    },
    { path: '/:pathMatch(.*)*', redirect: '/split' },
  ],
})

export default router
