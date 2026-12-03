'use client';

import { Chip } from '@heroui/react';
import { SOURCE_TYPE_META, type SourceType } from '@/lib/reviewers';

const COLOR: Record<SourceType, 'success' | 'accent' | 'warning' | 'default'> = {
  independent: 'success',
  owner: 'accent',
  retailer: 'warning',
  brand: 'default',
  unverified: 'default',
};

export default function SourceBadge({ type, note }: { type: SourceType; note?: string }) {
  const meta = SOURCE_TYPE_META[type];
  return (
    <Chip
      size="sm"
      variant="soft"
      color={COLOR[type]}
      className="rounded-full text-[10px] font-bold uppercase tracking-wide"
    >
      <span title={note ? `${meta.detail} ${note}` : meta.detail}>{meta.label}</span>
    </Chip>
  );
}
