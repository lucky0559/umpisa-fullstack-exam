'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { PenLine } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoginForm } from '@/features/auth/login-form';
import { safeNext, useMe } from '@/features/auth/hooks';

function RedirectIfSignedIn() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const me = useMe();
  useEffect(() => {
    if (me.isSuccess) router.replace(next);
  }, [me.isSuccess, next, router]);
  return null;
}

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-2 flex items-center gap-2 text-lg font-semibold">
            <PenLine aria-hidden className="size-5" />
            Pirma
          </div>
          <CardTitle className="text-2xl">Sign in</CardTitle>
          <CardDescription>File requests and sign off approvals in one place.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={null}>
            <RedirectIfSignedIn />
            <LoginForm />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
