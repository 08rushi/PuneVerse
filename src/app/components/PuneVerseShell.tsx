'use client';

import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import CityViewport from '../../scene/CityViewport';
import type { ProfileTriggerRequest } from '../../types/sceneBridge';
import { getFictionalProfile } from '../data/fictionalProfiles';
import ProfileCard from './ProfileCard';
import styles from './PuneVerseShell.module.css';

const nearbyProfileTrigger = 'button[data-pv-profile-trigger="nearby"]';

function subscribeToPageUrl() {
  // This prototype reads the query on page load and has no in-page URL controls.
  return () => {};
}

function readPerfHudOptIn() {
  return new URLSearchParams(window.location.search).get('perfHud') === '1';
}

function readServerPerfHud() {
  return false;
}

function isProfileIdValid(profileId: string) {
  return Boolean(getFictionalProfile(profileId));
}

function canRestoreFocus(trigger: HTMLElement) {
  return trigger.isConnected &&
    !trigger.matches(':disabled') &&
    !trigger.closest('[hidden], [inert], [aria-hidden="true"], [aria-disabled="true"]') &&
    trigger.getClientRects().length > 0 &&
    getComputedStyle(trigger).visibility === 'visible';
}

export default function PuneVerseShell() {
  const showPerfHud = useSyncExternalStore(subscribeToPageUrl, readPerfHudOptIn, readServerPerfHud);
  const [profileId, setProfileId] = useState<string | null>(null);
  const sceneRegion = useRef<HTMLElement>(null);
  const profileTrigger = useRef<HTMLElement | null>(null);
  const profileOpenLockRef = useRef<boolean>(false);
  const profile = profileId === null ? undefined : getFictionalProfile(profileId);

  useLayoutEffect(() => {
    if (profile) return;
    profileOpenLockRef.current = false;
    if (!profileTrigger.current) return;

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

  function openProfile(request: ProfileTriggerRequest): boolean {
    if (
      profile ||
      profileOpenLockRef.current ||
      profileTrigger.current ||
      !isProfileIdValid(request.profileId)
    ) {
      return false;
    }

    profileOpenLockRef.current = true;
    const scene = sceneRegion.current;
    const active = document.activeElement;
    const nearbyButton = active instanceof HTMLButtonElement &&
      active.matches(nearbyProfileTrigger) && scene?.contains(active)
      ? active
      : null;
    profileTrigger.current = nearbyButton ?? scene;
    setProfileId((activeId) => activeId ?? request.profileId);
    return true;
  }

  function closeProfile() {
    setProfileId(null);
  }

  return (
    <main className={styles.shell}>
      <header className={styles.header}>
        <h1>PuneVerse</h1>
        <span>Phase 0 prototype</span>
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
          isProfileIdValid={isProfileIdValid}
          isProfileOpen={Boolean(profile)}
          showPerfHud={showPerfHud}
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
