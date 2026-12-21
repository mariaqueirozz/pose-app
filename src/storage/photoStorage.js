import { Directory, File, Paths } from 'expo-file-system';

const photosDirectory = new Directory(Paths.document, 'posel-photos');

export async function initPhotoStorage() {
  if (!photosDirectory.exists) {
    photosDirectory.create({
      idempotent: true,
      intermediates: true,
    });
  }
}

export async function savePhotoLocally(sourceUri) {
  await initPhotoStorage();

  const filename = `posel-${Date.now()}.jpg`;
  const destination = new File(photosDirectory, filename);

  const source = new File(sourceUri);
  await source.copy(destination);

  return destination.uri;
}

// O iPhone pode mudar o caminho da pasta quando o app atualiza.
// Por isso, o endereço é montado de novo a partir do nome do arquivo.
export function resolvePhotoUri(uri) {
  const filename = uri.split('/').pop();
  return new File(photosDirectory, filename).uri;
}

export async function deleteLocalPhoto(uri) {
  const photoFile = new File(uri);

  if (photoFile.exists) {
    photoFile.delete();
  }
}