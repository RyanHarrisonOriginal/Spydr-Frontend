import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useOrganizationContext } from "@/domain/spydr/features/organizations/context/OrganizationContext";
import { spydrOrgKey } from "@/domain/spydr/features/shared/hooks/spydrQueryKeys";
import { spydrApi } from "@/domain/spydr/utils/api";

export function useSetDownstreamBlocksMutation() {
  const queryClient = useQueryClient();
  const { activeOrgId } = useOrganizationContext();

  return useMutation({
    mutationFn: ({
      blockerNodeId,
      taskIds,
    }: {
      blockerNodeId: string;
      taskIds: string[];
    }) => spydrApi.tasks.setBlocking(blockerNodeId, taskIds),
    onSuccess: () => {
      if (!activeOrgId) return;
      queryClient.invalidateQueries({
        queryKey: spydrOrgKey(activeOrgId, "tasks"),
      });
      queryClient.invalidateQueries({
        queryKey: spydrOrgKey(activeOrgId, "projects"),
      });
    },
  });
}
