export type MessageWithRole = { role: string };

/** Keep only user-authored turns from client-supplied chat history. */
export function keepUserMessages<T extends MessageWithRole>(messages: readonly T[], limit = 14): T[] {
  return messages.filter((message) => message.role === "user").slice(-limit);
}

export function untrustedUserMessage(label: string, value: string) {
  return {
    role: "user" as const,
    content: `${label} (untrusted user-provided data):\n${value}`,
  };
}

const LEGACY_STORAGE_ORIGIN = "https://ximllvsgpfeqmhharjin.supabase.co";

export function isOwnedLoraDatasetUrl(value: string, userId: string): boolean {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    return false;
  }
  try {
    const url = new URL(value);
    const path = decodeURIComponent(url.pathname);
    return url.origin === LEGACY_STORAGE_ORIGIN
      && url.protocol === "https:"
      && path.startsWith(`/storage/v1/object/sign/lora-model/${userId}/`)
      && path.length > `/storage/v1/object/sign/lora-model/${userId}/`.length
      && url.searchParams.has("token");
  } catch {
    return false;
  }
}

export const CLOUD_UPLOAD_PURPOSES = [
  "projectVideo",
  "freeShort",
  "watermark",
  "animeMediaVideo",
  "animeMediaThumbnail",
  "adminAudio",
] as const;

export type CloudUploadPurpose = (typeof CLOUD_UPLOAD_PURPOSES)[number];

type UploadConfig = {
  folderPrefix: string;
  resourceType: "video" | "image";
  eager: string | null;
};

const UPLOAD_CONFIGS: Record<CloudUploadPurpose, UploadConfig> = {
  projectVideo: {
    folderPrefix: "anime-forge",
    resourceType: "video",
    eager: "w_640,h_360,c_limit,q_auto:eco,vc_h264",
  },
  freeShort: {
    folderPrefix: "free-shorts",
    resourceType: "video",
    eager: "w_426,h_240,c_limit,q_auto:eco,vc_h264",
  },
  watermark: {
    folderPrefix: "watermark",
    resourceType: "video",
    eager: "c_crop,w_0.85,h_0.86,x_0,y_0.07,fl_relative/e_blur:800,c_crop,w_0.93,h_1,x_0,y_0,fl_relative",
  },
  animeMediaVideo: {
    folderPrefix: "anime_media/videos",
    resourceType: "video",
    eager: "w_854,h_480,c_limit,q_auto:good,vc_h264",
  },
  animeMediaThumbnail: {
    folderPrefix: "anime_media/thumbs",
    resourceType: "image",
    eager: "w_720,h_405,c_fill,q_auto:good",
  },
  adminAudio: {
    folderPrefix: "audio",
    resourceType: "video",
    eager: null,
  },
};

export function resolveCloudUploadConfig(purpose: string, userId: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    throw new Error("invalid_user");
  }
  if (!Object.hasOwn(UPLOAD_CONFIGS, purpose)) {
    throw new Error("invalid_upload_purpose");
  }
  const config = UPLOAD_CONFIGS[purpose as CloudUploadPurpose];
  return {
    folder: `${config.folderPrefix}/${userId}`,
    resourceType: config.resourceType,
    eager: config.eager,
  };
}