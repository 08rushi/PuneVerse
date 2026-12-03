import { notFound } from 'next/navigation';
import { DevScenePreview } from '../../../scene/DevScenePreview';

export const dynamic = 'force-dynamic';

export default function DevScenePage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }

  return <DevScenePreview />;
}
