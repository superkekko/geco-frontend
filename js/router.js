import { createRouter, createWebHashHistory } from 'vue-router';
import { authStore } from './auth/authStore.js';

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('./views/LoginView.js'),
    meta: { public: true },
  },
  {
    path: '/password-dimenticata',
    name: 'forgot-password',
    component: () => import('./views/ForgotPasswordView.js'),
    meta: { public: true },
  },
  {
    // Raggiunta dal link nelle email di reset password e di primo accesso.
    path: '/recupera-password/:token',
    name: 'reset-password',
    component: () => import('./views/ResetPasswordView.js'),
    props: (route) => ({ token: route.params.token }),
    meta: { public: true },
  },
  {
    path: '/',
    name: 'dashboard',
    component: () => import('./views/DashboardView.js'),
  },
  {
    path: '/clients',
    name: 'clients-list',
    component: () => import('./views/clients/ClientListView.js'),
  },
  {
    path: '/clients/:id',
    name: 'clients-detail',
    component: () => import('./views/clients/ClientDetailView.js'),
    props: (route) => ({ id: Number(route.params.id) }),
  },
  {
    path: '/quotations',
    name: 'quotations-list',
    component: () => import('./views/quotations/QuotationListView.js'),
  },
  {
    path: '/quotations/:id',
    name: 'quotations-detail',
    component: () => import('./views/quotations/QuotationDetailView.js'),
    props: (route) => ({ id: Number(route.params.id) }),
  },
  {
    path: '/projects',
    name: 'projects-list',
    component: () => import('./views/projects/ProjectListView.js'),
  },
  {
    path: '/projects/:id',
    name: 'projects-detail',
    component: () => import('./views/projects/ProjectDetailView.js'),
    props: (route) => ({ id: Number(route.params.id) }),
  },
  {
    path: '/tasks',
    name: 'tasks-list',
    component: () => import('./views/tasks/TaskListView.js'),
  },
  {
    path: '/tasks/:id',
    name: 'tasks-detail',
    component: () => import('./views/tasks/TaskDetailView.js'),
    props: (route) => ({ id: Number(route.params.id) }),
  },
  {
    path: '/issues',
    name: 'issues-list',
    component: () => import('./views/issues/IssueListView.js'),
  },
  {
    path: '/issues/:id',
    name: 'issues-detail',
    component: () => import('./views/issues/IssueDetailView.js'),
    props: (route) => ({ id: Number(route.params.id) }),
  },
  {
    path: '/employees',
    name: 'employees-list',
    component: () => import('./views/employees/EmployeeListView.js'),
  },
  {
    path: '/employees/:id',
    name: 'employees-detail',
    component: () => import('./views/employees/EmployeeDetailView.js'),
    props: (route) => ({ id: Number(route.params.id) }),
  },
  {
    path: '/users',
    name: 'users-list',
    component: () => import('./views/users/UserListView.js'),
  },
  {
    path: '/timesheets',
    name: 'timesheets-list',
    component: () => import('./views/timesheets/TimesheetListView.js'),
  },
  {
    path: '/timesheets/:id',
    name: 'timesheets-detail',
    component: () => import('./views/timesheets/TimesheetDetailView.js'),
    props: (route) => ({ id: Number(route.params.id) }),
  },
  {
    path: '/schedule',
    name: 'schedule',
    component: () => import('./views/schedule/ScheduleView.js'),
  },
  {
    path: '/invoices',
    name: 'invoices-list',
    component: () => import('./views/invoices/InvoiceListView.js'),
  },
  {
    path: '/invoices/:id',
    name: 'invoices-detail',
    component: () => import('./views/invoices/InvoiceDetailView.js'),
    props: (route) => ({ id: Number(route.params.id) }),
  },
  // Ultimo modulo rimasto: Company (multi-tenant, gestione tenant/abbonamenti).
  {
    path: '/company',
    name: 'company-list',
    component: () => import('./views/company/CompanyListView.js'),
  },
  {
    path: '/company/:id',
    name: 'company-detail',
    component: () => import('./views/company/CompanyDetailView.js'),
    props: (route) => ({ id: Number(route.params.id) }),
  },
  {
    path: '/cron',
    name: 'cron',
    component: () => import('./views/cron/CronView.js'),
  },
  {
    path: '/tools',
    name: 'tools',
    component: () => import('./views/tools/BulkToolsView.js'),
  },
  {
    path: '/profile',
    name: 'profile',
    component: () => import('./views/ProfileView.js'),
  },
  {
    path: '/notifications',
    name: 'notifications',
    component: () => import('./views/NotificationsView.js'),
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    redirect: '/',
  },
];

export const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

// Guardia di autenticazione: le rotte non marcate `meta.public` richiedono un token.
router.beforeEach((to) => {
  if (!to.meta.public && !authStore.isAuthenticated()) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }
  if (to.name === 'login' && authStore.isAuthenticated()) {
    return { name: 'dashboard' };
  }
  return true;
});
