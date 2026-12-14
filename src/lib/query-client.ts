import { QueryClient } from "@tanstack/react-query"

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,           // treat data as fresh for 30 s
      refetchOnWindowFocus: false, // don't reload every time you switch tabs
    },
  },
})