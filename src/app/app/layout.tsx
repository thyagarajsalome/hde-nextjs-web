import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'HDE | Dream Home Construction & Interior Cost Calculator',
  description: 'Calculate your dream home construction, materials BOQ, interior design, flooring, and MEP utility costs accurately.',
  robots: {
    index: false,
    follow: true,
  },
};

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
