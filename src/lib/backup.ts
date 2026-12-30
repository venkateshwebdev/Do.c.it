import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
export async function exportBackup(raw: string) {
  if (!(await Sharing.isAvailableAsync()))
    throw new Error('File sharing is not available on this device.');
  const file = new File(Paths.cache, `docit-backup-${Date.now()}.json`);
  try {
    file.create();
    await file.write(raw);
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Save your Doc.it backup',
      UTI: 'public.json',
    });
  } finally {
    if (file.exists) file.delete();
  }
}
export async function pickBackup(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain'],
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if ((asset.size || 0) > 10 * 1024 * 1024) throw new Error('Choose a backup smaller than 10 MB.');
  const file = new File(asset.uri);
  try {
    return await file.text();
  } finally {
    if (file.exists) file.delete();
  }
}
