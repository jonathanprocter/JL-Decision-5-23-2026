import { trpc } from "@/lib/trpc";

export function useAuth() {
  const utils = trpc.useUtils();
  const me = trpc.auth.me.useQuery(undefined, {
    retry: false,
  });
  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
    },
  });

  return {
    error: me.error,
    loading: me.isLoading,
    logout: () => logoutMutation.mutate(),
    logoutPending: logoutMutation.isPending,
    user: me.data ?? null,
  };
}
