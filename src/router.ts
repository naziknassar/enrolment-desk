import { createRouter, createWebHistory } from 'vue-router'
import { setSignedOutHandler } from '@/api/client'
import { translate, type MessageKey } from '@/i18n'
import { useAuthStore } from '@/stores/auth'

declare module 'vue-router' {
  interface RouteMeta {
    title: MessageKey
    public?: boolean
    adminOnly?: boolean
  }
}

const StudentForm = () => import('@/views/StudentFormView.vue')

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { title: 'login.title', public: true },
    },
    {
      path: '/',
      name: 'dashboard',
      component: () => import('@/views/DashboardView.vue'),
      meta: { title: 'dashboard.title' },
    },
    {
      path: '/students',
      name: 'students',
      component: () => import('@/views/StudentsView.vue'),
      meta: { title: 'students.title' },
    },
    {
      path: '/students/import',
      name: 'student-import',
      component: () => import('@/views/ImportView.vue'),
      meta: { title: 'import.title', adminOnly: true },
    },
    {
      path: '/students/:id(\\d+)/receipts/:paymentId(\\d+)',
      name: 'receipt',
      component: () => import('@/views/ReceiptView.vue'),
      meta: { title: 'receipt.title' },
    },
    {
      path: '/programs',
      name: 'programs',
      component: () => import('@/views/ProgramsView.vue'),
      meta: { title: 'programs.title', adminOnly: true },
    },
    {
      path: '/users',
      name: 'users',
      component: () => import('@/views/UsersView.vue'),
      meta: { title: 'users.title', adminOnly: true },
    },
    {
      path: '/activity',
      name: 'activity',
      component: () => import('@/views/ActivityView.vue'),
      meta: { title: 'activity.title', adminOnly: true },
    },
    {
      path: '/students/new',
      name: 'student-new',
      component: StudentForm,
      meta: { title: 'form.addTitle', adminOnly: true },
    },
    {
      path: '/students/:id(\\d+)',
      name: 'student',
      component: () => import('@/views/StudentView.vue'),
      meta: { title: 'students.student' },
    },
    {
      path: '/students/:id(\\d+)/edit',
      name: 'student-edit',
      component: StudentForm,
      meta: { title: 'form.editTitle', adminOnly: true },
    },
    {
      path: '/:path(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundView.vue'),
      meta: { title: 'notFound.title', public: true },
    },
  ],
})

/* A convenience for the user only. The API enforces the same rules. */
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.restore()
  if (!auth.user && !to.meta.public) return { name: 'login', query: { next: to.fullPath } }
  if (auth.user && to.name === 'login') return { name: 'dashboard' }
  if (to.meta.adminOnly && !auth.isAdmin) return { name: 'students' }
})

router.afterEach((to) => {
  document.title = `${translate(to.meta.title)} · ${translate('app.name')}`
})

setSignedOutHandler(() => {
  useAuthStore().signOut()
  void router.push({ name: 'login' })
})
