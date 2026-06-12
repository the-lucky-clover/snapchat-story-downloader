export interface SnapchatUser {
  username: string;
  displayName: string;
  bio: string;
  subscribers: number;
  subscriberCountText: string;
  profilePictureUrl: string;
  bitmojiId?: string;
  isFallbackSalvaged?: boolean;
}

export interface SnapchatSnap {
  id: string;
  url: string;
  mediaType: "VIDEO" | "IMAGE";
  timestamp: number; // UTC Epoch Seconds
  duration: number; // Seconds
  caption: string;
  thumbnail?: string;
  location?: {
    name: string;
    lat: number;
    lng: number;
  };
  width?: number;
  height?: number;
  sizeBytes?: number;
}

export interface SnapchatStoriesResponse {
  success: boolean;
  user: SnapchatUser;
  stories: SnapchatSnap[];
  error?: string;
}
