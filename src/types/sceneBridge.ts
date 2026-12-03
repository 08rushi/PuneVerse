export interface ProfileTriggerRequest {
  profileId: string;
  inputMethod: 'keyboard' | 'click' | 'touch';
}

export interface CityViewportProps {
  onOpenProfile: (request: ProfileTriggerRequest) => void;
  isProfileOpen: boolean;
  showPerfHud?: boolean;
}
