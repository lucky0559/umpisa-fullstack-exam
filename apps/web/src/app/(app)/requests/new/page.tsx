'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { useCreateRequest } from '@/features/requests/hooks';
import { RequestForm } from '@/features/requests/request-form';
import { ApiError } from '@/lib/api-client';

export default function NewRequestPage() {
  const router = useRouter();
  const create = useCreateRequest();

  return (
    <>
      <PageHeader
        title="New request"
        description="Your manager reviews first. Larger requests also go to HR or Finance."
      />
      <Card className="max-w-2xl">
        <CardContent>
          <RequestForm
            isSubmitting={create.isPending}
            serverErrors={create.error instanceof ApiError ? create.error.errors : undefined}
            onSubmit={(input) =>
              create.mutate(input, {
                onSuccess: (created) => {
                  toast.success(`Request ${created.reference} submitted`);
                  router.push(`/requests/${created.id}`);
                },
                onError: (e) => toast.error(e instanceof ApiError ? e.message : 'Could not submit'),
              })
            }
          />
        </CardContent>
      </Card>
    </>
  );
}
