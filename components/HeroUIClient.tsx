'use client';

import type { ReactNode } from 'react';
import { Alert } from '@heroui/react';

export { Alert, Button, Card, Chip, Separator, Surface } from '@heroui/react';

export function HeroAlert({
  status = 'default',
  title,
  description,
  className,
}: {
  status?: 'default' | 'accent' | 'success' | 'warning' | 'danger';
  title: ReactNode;
  description?: ReactNode;
  className?: string;
}) {
  return (
    <Alert status={status} className={className}>
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{title}</Alert.Title>
        {description && <Alert.Description>{description}</Alert.Description>}
      </Alert.Content>
    </Alert>
  );
}
