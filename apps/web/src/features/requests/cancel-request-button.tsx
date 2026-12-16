'use client';

import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api-client';
import { useCancelRequest } from './hooks';

export function CancelRequestButton({ id }: { id: string }) {
  const cancel = useCancelRequest(id);
  return (
    <ConfirmDialog
      trigger={<Button variant="destructive">Cancel request</Button>}
      title="Cancel this request?"
      description="Your approver will be notified and this cannot be undone."
      confirmLabel="Yes, cancel it"
      cancelLabel="Keep it"
      tone="destructive"
      isPending={cancel.isPending}
      onConfirm={() =>
        cancel.mutate(undefined, {
          onSuccess: () => toast.success('Request cancelled'),
          onError: (e) => toast.error(e instanceof ApiError ? e.message : 'Could not cancel'),
        })
      }
    />
  );
}
