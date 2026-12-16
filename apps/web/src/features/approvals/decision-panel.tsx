'use client';

import { decisionSchema } from '@pirma/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { FormField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useDecide } from './hooks';

export function DecisionPanel({ requestId, onDone }: { requestId: string; onDone?: () => void }) {
  const router = useRouter();
  const decide = useDecide(requestId);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string>();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const trimmed = comment.trim();

  const submit = (action: 'APPROVE' | 'REJECT') => {
    const input = decisionSchema.parse({ action, ...(trimmed && { comment: trimmed }) });
    decide.mutate(input, {
      onSuccess: () => {
        toast.success(action === 'APPROVE' ? 'Request approved' : 'Request rejected');
        onDone?.();
        router.push('/approvals');
      },
    });
  };

  const startReject = () => {
    const check = decisionSchema.safeParse({ action: 'REJECT', comment: trimmed });
    if (!check.success) {
      setError('Add a comment explaining the rejection');
      return;
    }
    setError(undefined);
    setConfirmOpen(true);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your decision</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <FormField
          label="Comment"
          htmlFor="decision-comment"
          hint="Optional when approving, required when rejecting."
          error={error}
        >
          <Textarea
            rows={3}
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              setError(undefined);
            }}
          />
        </FormField>
        <div className="flex flex-wrap gap-2">
          <Button
            className="min-h-11"
            disabled={decide.isPending}
            onClick={() => submit('APPROVE')}
          >
            {decide.isPending ? 'Approving…' : 'Approve'}
          </Button>
          <Button
            variant="destructive"
            className="min-h-11"
            disabled={decide.isPending}
            onClick={startReject}
          >
            Reject
          </Button>
        </div>
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="Reject this request?"
          description="The requester will see your comment. This cannot be undone."
          confirmLabel="Yes, reject"
          cancelLabel="Go back"
          tone="destructive"
          isPending={decide.isPending}
          onConfirm={() => submit('REJECT')}
        />
      </CardContent>
    </Card>
  );
}
