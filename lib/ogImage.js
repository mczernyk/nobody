import { urlFor } from './client';
import { DEFAULT_OG_IMAGE, OG_IMAGE_VERSION } from './siteMeta';

export function getShareImageUrl(source) {
  if (!source?.asset?._ref) {
    return DEFAULT_OG_IMAGE;
  }

  try {
    const url = urlFor(source)
      .width(1200)
      .height(630)
      .fit('crop')
      .format('jpg')
      .quality(85)
      .url();

    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}v=${OG_IMAGE_VERSION}`;
  } catch {
    return DEFAULT_OG_IMAGE;
  }
}
