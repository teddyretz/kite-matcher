import Link from 'next/link';
import { Card } from '@/components/HeroUIClient';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <Card className="p-8 text-center">
        <h1 className="mb-3 text-2xl font-extrabold text-foreground">Page not found</h1>
        <p className="mb-6 text-sm text-muted">That kite or page isn&apos;t in the catalog.</p>
        <Link href="/kites" className="button button--primary mx-auto rounded-full px-6 font-semibold">
          Browse all kites →
        </Link>
      </Card>
    </div>
  );
}
