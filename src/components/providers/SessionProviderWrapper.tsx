'use client';

import type { PropsWithChildren } from 'react';
import { SessionProvider } from 'next-auth/react';

export default function SessionProviderWrapper({ children }: PropsWithChildren) {
    return <SessionProvider>{children}</SessionProvider>;
}
