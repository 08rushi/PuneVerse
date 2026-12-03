'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import CityViewport from '../../scene/CityViewport';
import type { ProfileTriggerRequest } from '../../types/sceneBridge';
import { getFictionalProfile, sampleProfileId } from '../data/fictionalProfiles';
import ProfileCard from './ProfileCard';
import styles from './PuneVerseShell.module.css';

export default function PuneVerseShell() {
  const [profileId, setProfileId] = useState<string | null>(null);
  const sceneRegion = useRef<HTMLElement>(null);
  const profileTrigger = useRef<HTMLElement | null>(null);
  const profile = profileId === null ? undefined : getFictionalProfile(profileId);

  useLayoutEffect(() => {
    if (profile || !profileTrigger.current) return;

    const trigger = profileTrigger.current;
    profileTrigger.current = null;
    if (trigger.isConnected) trigger.focus({ preventScroll: true });
    if (document.activeElement !== trigger) {
      sceneRegion.current?.focus({ preventScroll: true });
    }
  }, [profile]);

  function openProfile(request: ProfileTriggerRequest, trigger = sceneRegion.current) {
    if (profile || !getFictionalProfile(request.profileId)) return;

    profileTrigger.current ??= trigger;
    setProfileId((activeId) => activeId ?? request.profileId);
  }

  function closeProfile() {
    setProfileId(null);
  }

  return (
    <main className={styles.shell}>
      <header className={styles.header}>
        <h1>PuneVerse</h1>
        <div className={styles.headerMeta}>
          <span>Phase 0 prototype</span>
          <button
            type="button"
            className={styles.previewButton}
            aria-haspopup="dialog"
            aria-expanded={Boolean(profile)}
            onClick={(event) => {
              const nativeEvent = event.nativeEvent;
              const isTouch = 'pointerType' in nativeEvent && nativeEvent.pointerType === 'touch';
              openProfile({
                profileId: sampleProfileId,
                inputMethod: event.detail === 0 ? 'keyboard' : isTouch ? 'touch' : 'click',
              }, event.currentTarget);
            }}
          >
            Demo profile (temporary)
          </button>
        </div>
      </header>

      <section className={styles.scene} aria-label="City viewport" tabIndex={-1} ref={sceneRegion}>
        <CityViewport
          onOpenProfile={openProfile}
          isProfileOpen={Boolean(profile)}
          showPerfHud
        />
      </section>

      <footer className={styles.controls}>
        <span><kbd>Tab</kbd> Move focus</span>
        <span><kbd>Enter</kbd> Activate</span>
        <span><kbd>Esc</kbd> Close profile</span>
      </footer>

      <ProfileCard profile={profile} onClose={closeProfile} />
    </main>
  );
}
