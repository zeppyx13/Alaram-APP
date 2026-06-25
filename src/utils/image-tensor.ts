import * as tf from '@tensorflow/tfjs';
import { decodeJpeg } from '@tensorflow/tfjs-react-native';
import { EncodingType, readAsStringAsync } from 'expo-file-system/legacy';

export async function imageUriToTensor(uri: string): Promise<tf.Tensor3D> {
  const base64 = await readAsStringAsync(uri, { encoding: EncodingType.Base64 });
  const buffer = tf.util.encodeString(base64, 'base64').buffer;
  const raw = new Uint8Array(buffer);
  return decodeJpeg(raw, 3);
}
