import { urlFor } from './client';
import { DEFAULT_OG_IMAGE } from './siteMeta';

export function getShareImageUrl(source) {
  if (!source?.asset?._ref) {
    return DEFAULT_OG_IMAGE;
  }

  try {
    return urlFor(source)
      .width(1200)
      .height(630)
      .fit('crop')
      .auto('format')
      .url();
  } catch {
    return DEFAULT_OG_IMAGE;
  }
}
