import { useId, useLayoutEffect, useRef } from 'react';
import type { FictionalProfile } from '../data/fictionalProfiles';
import styles from './ProfileCard.module.css';

interface ProfileCardProps {
  profile: FictionalProfile | undefined;
  onClose: () => void;
}

export default function ProfileCard({ profile, onClose }: ProfileCardProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const biographyId = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (profile && !dialog.open) {
      dialog.showModal();
      closeRef.current?.focus();
    } else if (!profile && dialog.open) {
      dialog.close();
    }
  }, [profile]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={profile ? titleId : undefined}
      aria-describedby={profile ? biographyId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        if (!event.currentTarget.open && profile) onClose();
      }}
    >
      {profile && (
        <>
          <header className={styles.header}>
            <div>
              <p className={styles.label}>Fictional demo profile</p>
              <h2 id={titleId}>{profile.name}</h2>
              <p className={styles.role}>{profile.role}</p>
              <p className={styles.location}>{profile.location}</p>
            </div>
            <button
              type="button"
              ref={closeRef}
              className={styles.close}
              aria-label="Close profile"
              onClick={onClose}
            >
              Close
            </button>
          </header>
          <p id={biographyId}>{profile.biography}</p>
          <h3>Skills</h3>
          <ul className={styles.skills}>
            {profile.skills.map((skill) => <li key={skill}>{skill}</li>)}
          </ul>
        </>
      )}
    </dialog>
  );
}
