import type { WorldDefinition } from './world';

export interface ProfileTriggerRequest {
  profileId: string;
  inputMethod: 'keyboard' | 'click' | 'touch';
}

export interface CityViewportProps {
  onOpenProfile: (request: ProfileTriggerRequest) => boolean;
  isProfileOpen: boolean;
  showPerfHud?: boolean;
  world?: WorldDefinition;
  isProfileIdValid?: (profileId: string) => boolean;
}
