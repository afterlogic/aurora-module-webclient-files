import type { RouteRecordRaw } from 'vue-router'

import { FILES_ROUTE_NAME, getFilesPath } from '../config/hashModuleNames'

export function createFilesRoutes(): RouteRecordRaw[] {
  return [
    {
      path: `${getFilesPath()}/:pathMatch(.*)*`,
      name: FILES_ROUTE_NAME,
      component: () => import('../views/FilesView.vue'),
    },
  ]
}
