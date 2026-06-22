import * as tf from '@tensorflow/tfjs';
import { decodeJpeg } from '@tensorflow/tfjs-react-native';
// SDK 56 moved the string-read API to the legacy entrypoint.
import { EncodingType, readAsStringAsync } from 'expo-file-system/legacy';

/**
 * Decode an Expo camera JPEG (by file URI) into a 3-channel image tensor.
 * Caller MUST dispose the returned tensor after use.
 */
export async function imageUriToTensor(uri: string): Promise<tf.Tensor3D> {
  const base64 = await readAsStringAsync(uri, { encoding: EncodingType.Base64 });
  const buffer = tf.util.encodeString(base64, 'base64').buffer;
  const raw = new Uint8Array(buffer);
  return decodeJpeg(raw, 3);
}
