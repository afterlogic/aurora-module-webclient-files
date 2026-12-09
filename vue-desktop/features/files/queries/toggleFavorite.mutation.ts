import { useMutation } from '@tanstack/vue-query'

import { postFilesMethod } from '../utils/filesApi'

export interface FavoriteFileRef {
  storageType: string
  path: string
  name: string
}

export function useToggleFavoriteMutation() {
  return useMutation({
    mutationFn: async ({
      isFavorite,
      item,
    }: {
      isFavorite: boolean
      item: FavoriteFileRef
    }) => {
      const method = isFavorite ? 'RemoveFromFavorites' : 'AddToFavorites'

      return postFilesMethod(method, {
        Items: [
          {
            Type: item.storageType,
            Path: item.path,
            Name: item.name,
          },
        ],
      })
    },
  })
}
