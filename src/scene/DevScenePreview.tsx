'use client';

import CityViewport from './CityViewport';

export function DevScenePreview() {
  return (
    <div className="pv-dev-preview-shell">
      <CityViewport
        onOpenProfile={() => {}}
        isProfileOpen={false}
        showPerfHud
      />
    </div>
  );
}
