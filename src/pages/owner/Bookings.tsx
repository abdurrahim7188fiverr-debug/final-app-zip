import { lazyWithRetry } from '@/lib/lazyWithRetry';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { PageGuide } from '@/components/PageGuide';
import { GUIDES } from '@/lib/pageGuides';
import { FeatureGate } from '@/components/FeatureGate';

const Reservations = lazyWithRetry(() => import('./Reservations'));

const TabFallback = () => (
  <div className="flex items-center justify-center py-20">
    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const Bookings = () => {
  const { t } = useTranslation();
  return (
    <div>
      <div className="border-b border-border bg-card">
        <div className="px-4 md:px-6 py-4">
          <h1 className="text-2xl font-extrabold">{t('ownerBookings.title')}</h1>
        </div>
      </div>

      <Suspense fallback={<TabFallback />}>
        <FeatureGate feature="reservations" blockEntirePage title={t('ownerBookings.gate')}>
          <Reservations />
        </FeatureGate>
      </Suspense>

      {GUIDES['bookings:reservations'] && (
        <PageGuide
          title={GUIDES['bookings:reservations'].title}
          steps={GUIDES['bookings:reservations'].steps}
          outcomes={GUIDES['bookings:reservations'].outcomes}
        />
      )}
    </div>
  );
};

export default Bookings;