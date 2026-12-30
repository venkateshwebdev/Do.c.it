import type React from 'react';
import type { View } from 'react-native';
import { captureRef, releaseCapture } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
export async function shareCard(
  view: React.RefObject<React.ComponentRef<typeof View> | null>,
  _svg: string,
  height: number,
) {
  if (!(await Sharing.isAvailableAsync()))
    throw new Error('Sharing is unavailable on this device.');
  const uri = await captureRef(view, {
    format: 'png',
    quality: 1,
    width: 1080,
    height,
    result: 'tmpfile',
  });
  try {
    await Sharing.shareAsync(uri, {
      mimeType: 'image/png',
      UTI: 'public.png',
      dialogTitle: 'Share your Doc.it story',
    });
  } finally {
    releaseCapture(uri);
  }
}
