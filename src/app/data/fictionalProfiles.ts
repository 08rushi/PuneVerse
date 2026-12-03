export interface FictionalProfile {
  name: string;
  role: string;
  location: string;
  biography: string;
  skills: readonly string[];
}

export const sampleProfileId = 'aditya-patil';

const adityaPatil: FictionalProfile = {
  name: 'Aditya Patil',
  role: 'Frontend Developer',
  location: 'Pune, Maharashtra',
  biography:
    "A technology enthusiast interested in building digital experiences and connecting with Pune's developer community.",
  skills: ['React', 'JavaScript', 'UI Development'],
};

export function getFictionalProfile(id: string): FictionalProfile | undefined {
  return id === sampleProfileId ? adityaPatil : undefined;
}
