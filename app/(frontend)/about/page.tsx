import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'About | Why FindMyKite Exists',
  description:
    'FindMyKite is an independent kite buying advisor: no sponsors, no paid placements, review summaries with every source labeled by who made it.',
  alternates: { canonical: `${SITE_URL}/about` },
};

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-16">
      <h1 className="text-3xl font-bold text-slate mb-6">About FindMyKite</h1>

      <div className="space-y-8 text-gray-600 leading-relaxed">
        <section>
          <h2 className="text-xl font-bold text-slate mb-3">Hey, I&apos;m Ted</h2>
          <p>
            I love to kite. I&apos;m not a pro or a brand ambassador or anything like that.
            I just spend way too much time thinking, reading, and watching videos about kites.
          </p>
          <p className="mt-3">
            A while back I was trying to figure out my next kite to get and I realized most
            of what is on the internet is not good. Most shops want you to buy kites no matter
            if they are right for you or not. Most reviewers are sponsored or get their kites for free.
          </p>
          <p className="mt-3">
            So I built this. It&apos;s a work in progress and probably has some rough edges,
            but the idea is simple: tell it how you ride, and it shows you what fits. If you
            have feedback or want to help make it better, I&apos;d genuinely love to hear from you.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate mb-3">Reviews I actually trust</h2>
          <p>
            The places I actually listen to and like:{' '}
            <a href="https://www.youtube.com/channel/UCqYmOgADcUgcMmme-MtKfww" target="_blank" rel="noopener noreferrer" className="text-ocean hover:underline font-medium">Jason Montreal</a>
            {' '}on YouTube.{' '}
            <a href="https://www.reddit.com/r/Kiteboarding/" target="_blank" rel="noopener noreferrer" className="text-ocean hover:underline font-medium">r/kiteboarding on Reddit</a>
            , where random people post their honest takes and you can tell who actually rides
            the gear. And{' '}
            <a href="https://www.kiteforum.com/" target="_blank" rel="noopener noreferrer" className="text-ocean hover:underline font-medium">Kiteforum</a>
            , which has been around forever and still has solid discussion if you dig through it.
            That&apos;s the data source for a lot of what I build here.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate mb-3">How the matching works</h2>
          <p>
            Every kite is scored against your discipline, board, bar system, wind speed,
            budget, construction, bar pressure, flying style, and skill level. Skill level
            shifts what gets weighed heavier: beginners get more weight on relaunch and
            depower, while advanced riders can let canopy performance drive the ranking.
            If you enter your weight, it also estimates kite size and 2- or 3-kite quivers
            for your wind range.
          </p>
          <p className="mt-3">
            The fit percentage is a rough guide. Review counts and commercial labels sit
            separately from the score so a well-reviewed kite never jumps ahead of a better
            physical fit. Two kites with the same score can still feel different on the water,
            so use the shortlist to narrow your demo list down to two or three options.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate mb-3">No sponsors, no affiliates</h2>
          <p>
            Nobody pays me to put their kite higher in the results. There are no affiliate links.
            No brand deals. I pay for the hosting and the development myself because I wanted a
            tool that doesn&apos;t have strings attached. If a kite scores well it&apos;s because
            the math says it matches what you&apos;re looking for, not because someone wrote me a check.
          </p>
          <p className="mt-3">
            The reviews are a different story, because nobody in kiting reviews for free. So every
            source on the site is labeled: independent reviewers, owners posting on forums, shops that
            sell the kite they&apos;re reviewing, and the brands themselves. Shop reviews can still be
            useful, you just deserve to know who&apos;s talking. Brand videos never count toward a rating.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate mb-3">What I&apos;m working on</h2>
          <p>
            The{' '}
            <Link href="/deals" className="text-ocean hover:underline font-medium">
              Used Deals finder
            </Link>{' '}
            is now live and checks used kite stock across six shops every day. Kiting is an
            expensive hobby and retail margins are high, so I want to keep expanding that feed
            to more shops and demo fleets.
          </p>
          <p className="mt-3">
            More rider reviews would also help. If you have a good or bad experience with a kite,
            leave a review on its page.
          </p>
        </section>

        <section className="bg-sand/10 rounded-xl p-6 border border-sand/20">
          <h2 className="text-xl font-bold text-sand-dark mb-3">Support the site</h2>
          <p className="text-gray-600">
            I pay for everything out of pocket and I&apos;m adding a tip jar soon. If FindMyKite
            has helped you at all, that&apos;ll be the way to support it. No pressure, but it
            would help me keep things running and keep adding new kites every season.
          </p>
          <p className="mt-4 text-sm text-gray-500 italic">
            Tip jar coming soon.
          </p>
        </section>

        <section className="bg-ocean/5 rounded-xl p-6">
          <h2 className="text-xl font-bold text-ocean mb-3">Say hi</h2>
          <p>
            Got a kite that should be on here? Found something broken? Just want to talk kites?
            Hit me up at{' '}
            <a href="mailto:hello@findmykite.com" className="text-ocean hover:underline font-medium">
              hello@findmykite.com
            </a>
          </p>
        </section>
      </div>
    </div>
  );
}
