'use client';

import { useRef, useState } from 'react';
import type { CityViewportProps, ProfileTriggerRequest } from '../../types/sceneBridge';
import { getFictionalProfile, sampleProfileId } from '../data/fictionalProfiles';
import ProfileCard from './ProfileCard';
import styles from './PuneVerseShell.module.css';

function ScenePlaceholder({ onOpenProfile, isProfileOpen }: CityViewportProps) {
  return (
    <div className={styles.placeholder}>
      <h2>City preview unavailable</h2>
      <button
        type="button"
        className={styles.previewButton}
        aria-haspopup="dialog"
        aria-expanded={isProfileOpen}
        onClick={(event) => {
          const nativeEvent = event.nativeEvent;
          const isTouch = 'pointerType' in nativeEvent && nativeEvent.pointerType === 'touch';
          onOpenProfile({
            profileId: sampleProfileId,
            inputMethod: event.detail === 0 ? 'keyboard' : isTouch ? 'touch' : 'click',
          });
        }}
      >
        Open demo profile
      </button>
    </div>
  );
}

export default function PuneVerseShell() {
  const [profileId, setProfileId] = useState<string | null>(null);
  const sceneRegion = useRef<HTMLElement>(null);
  const profileTrigger = useRef<HTMLElement | null>(null);
  const profile = profileId === null ? undefined : getFictionalProfile(profileId);

  function openProfile(request: ProfileTriggerRequest) {
    if (profile || !getFictionalProfile(request.profileId)) return;

    const activeElement = document.activeElement;
    profileTrigger.current =
      activeElement instanceof HTMLElement && sceneRegion.current?.contains(activeElement)
        ? activeElement
        : null;
    setProfileId(request.profileId);
  }

  function closeProfile() {
    setProfileId(null);
    const trigger = profileTrigger.current;
    profileTrigger.current = null;

    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    if (!trigger || document.activeElement !== trigger) {
      sceneRegion.current?.focus({ preventScroll: true });
    }
  }

  return (
    <main className={styles.shell}>
      <header className={styles.header}>
        <h1>PuneVerse</h1>
        <span>Phase 0 prototype</span>
      </header>

      <section className={styles.scene} aria-label="City viewport" tabIndex={-1} ref={sceneRegion}>
        <ScenePlaceholder onOpenProfile={openProfile} isProfileOpen={Boolean(profile)} />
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
