'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import CityViewport from '../../scene/CityViewport';
import type { ProfileTriggerRequest } from '../../types/sceneBridge';
import { getFictionalProfile, sampleProfileId } from '../data/fictionalProfiles';
import ProfileCard from './ProfileCard';
import styles from './PuneVerseShell.module.css';

const nearbyProfileTrigger = 'button[data-pv-profile-trigger="nearby"]';

function canRestoreFocus(trigger: HTMLElement) {
  return trigger.isConnected &&
    !trigger.matches(':disabled') &&
    !trigger.closest('[hidden], [inert], [aria-hidden="true"], [aria-disabled="true"]') &&
    trigger.getClientRects().length > 0 &&
    getComputedStyle(trigger).visibility === 'visible';
}

export default function PuneVerseShell() {
  const [profileId, setProfileId] = useState<string | null>(null);
  const sceneRegion = useRef<HTMLElement>(null);
  const profileTrigger = useRef<HTMLElement | null>(null);
  const profile = profileId === null ? undefined : getFictionalProfile(profileId);

  useLayoutEffect(() => {
    if (profile || !profileTrigger.current) return;

    const trigger = profileTrigger.current;
    profileTrigger.current = null;
    const scene = sceneRegion.current;
    if (trigger !== scene && canRestoreFocus(trigger)) {
      trigger.focus({ preventScroll: true });
      if (document.activeElement === trigger) return;
    }

    const gameplayViewport = scene?.querySelector<HTMLElement>('.pv-viewport-root[tabindex="0"]');
    if (gameplayViewport && canRestoreFocus(gameplayViewport)) {
      gameplayViewport.focus({ preventScroll: true });
    }
    if (!gameplayViewport || document.activeElement !== gameplayViewport) {
      if (scene && canRestoreFocus(scene)) scene.focus({ preventScroll: true });
    }
  }, [profile]);

  function openProfile(request: ProfileTriggerRequest, trigger?: HTMLButtonElement) {
    if (profile || profileTrigger.current || !getFictionalProfile(request.profileId)) return;

    const scene = sceneRegion.current;
    const active = document.activeElement;
    const nearbyButton = active instanceof HTMLButtonElement &&
      active.matches(nearbyProfileTrigger) && scene?.contains(active)
      ? active
      : null;
    profileTrigger.current = trigger ?? nearbyButton ?? scene;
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

      <section
        className={styles.scene}
        aria-label="City viewport"
        tabIndex={-1}
        ref={sceneRegion}
        onClickCapture={(event) => {
          const target = event.target;
          const button = target instanceof Element
            ? target.closest<HTMLButtonElement>(nearbyProfileTrigger)
            : null;
          if (button && event.currentTarget.contains(button) && canRestoreFocus(button)) {
            button.focus({ preventScroll: true });
          }
        }}
      >
        <CityViewport
          onOpenProfile={openProfile}
          isProfileOpen={Boolean(profile)}
          showPerfHud
        />
      </section>

      <footer className={styles.controls}>
        <span className={styles.keyboardHint}><kbd>WASD</kbd> / <kbd>Arrow keys</kbd> · Move</span>
        <span className={styles.keyboardHint}>Click or <kbd>Tab</kbd> into the viewport for keyboard controls</span>
        <span className={styles.keyboardHint}><kbd>E</kbd> · Interact when nearby</span>
        <span className={styles.keyboardHint}>Click a nearby marker to open its profile</span>
        <span className={styles.keyboardHint}><kbd>Escape</kbd> · Close profile</span>
        <span className={styles.touchHint}>Drag the joystick to move.</span>
        <span className={styles.touchHint}>Tap a nearby marker to open its profile.</span>
      </footer>

      <ProfileCard profile={profile} onClose={closeProfile} />
    </main>
  );
}
