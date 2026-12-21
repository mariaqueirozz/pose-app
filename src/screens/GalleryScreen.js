import { useEffect, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';

import * as MediaLibrary from 'expo-media-library/legacy';
import * as Sharing from 'expo-sharing';

import { useTheme } from '../theme/ThemeContext';
import { getPhotos } from '../storage/database';

export default function GalleryScreen({ onBack }) {
  const { colors, isDark } = useTheme();
  const styles = createStyles(colors);

  const [activeTab, setActiveTab] = useState('posel');
  const [photos, setPhotos] = useState([]);
  const [phonePhotos, setPhonePhotos] = useState([]);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadPoselPhotos() {
    try {
      const savedPhotos = await getPhotos();
      setPhotos(savedPhotos);
    } catch (error) {
      console.error('Erro ao carregar POSE:', error);
      Alert.alert('Ops!', 'Não foi possível carregar suas fotos.');
    }
  }

  async function loadPhonePhotos() {
    try {
      const permission =
        await MediaLibrary.requestPermissionsAsync(false);

      if (!permission.granted) {
        Alert.alert(
          'Permissão necessária',
          'Autorize o acesso às fotos do celular para visualizar sua galeria.'
        );
        return;
      }

      const result = await MediaLibrary.getAssetsAsync({
        first: 100,
        mediaType: ['photo'],
        sortBy: [['creationTime', false]],
      });

      const photosWithUris = await Promise.all(
        result.assets.map(async (asset) => {
          try {
            const info = await MediaLibrary.getAssetInfoAsync(asset);

            return {
              ...asset,
              uri: info.localUri || info.uri || asset.uri,
            };
          } catch (error) {
            console.log('Erro ao obter foto:', error);
            return null;
          }
        })
      );

      setPhonePhotos(photosWithUris.filter(Boolean));
    } catch (error) {
      console.error('Erro ao carregar galeria do celular:', error);

      Alert.alert(
        'Ops!',
        'Não foi possível carregar as fotos do celular.'
      );
    }
  }

  async function changeTab(tab) {
    setActiveTab(tab);
    setSelectedPhoto(null);
    setLoading(true);

    if (tab === 'posel') {
      await loadPoselPhotos();
    } else {
      await loadPhonePhotos();
    }

    setLoading(false);
  }

  useEffect(() => {
    async function initialize() {
      await loadPoselPhotos();
      setLoading(false);
    }

    initialize();
  }, []);

  async function openPhoto(photo, source) {
    try {
      let uri = photo.uri;

      if (source === 'phone') {
        const info = await MediaLibrary.getAssetInfoAsync(photo);
        uri = info.localUri || info.uri || photo.uri;
      }

      setSelectedPhoto({
        ...photo,
        uri,
        source,
      });
    } catch (error) {
      console.error('Erro ao abrir fotografia:', error);
      Alert.alert('Ops!', 'Não foi possível abrir essa fotografia.');
    }
  }

  async function handleSaveToPhone() {
    if (!selectedPhoto || selectedPhoto.source !== 'posel') {
      return;
    }

    try {
      setSaving(true);

      const permission =
        await MediaLibrary.requestPermissionsAsync(true);

      if (!permission.granted) {
        Alert.alert(
          'Permissão necessária',
          'Autorize o acesso à galeria para salvar sua fotografia.'
        );
        return;
      }

      await MediaLibrary.saveToLibraryAsync(selectedPhoto.uri);

      Alert.alert(
        'Fotografia salva!',
        'Sua foto também está disponível na galeria do celular.'
      );
    } catch (error) {
      console.error('Erro ao salvar fotografia:', error);
      Alert.alert('Ops!', 'Não foi possível salvar a fotografia.');
    } finally {
      setSaving(false);
    }
  }

  async function handleShare() {
    if (!selectedPhoto) return;

    try {
      const available = await Sharing.isAvailableAsync();

      if (!available) {
        Alert.alert(
          'Indisponível',
          'O compartilhamento não está disponível neste dispositivo.'
        );
        return;
      }

      await Sharing.shareAsync(selectedPhoto.uri);
    } catch (error) {
      console.error('Erro ao compartilhar:', error);
      Alert.alert('Ops!', 'Não foi possível compartilhar a fotografia.');
    }
  }

  function renderPhoto({ item }) {
    const source = activeTab === 'posel' ? 'posel' : 'phone';

    return (
      <TouchableOpacity
        style={styles.photoContainer}
        onPress={() => openPhoto(item, source)}
        activeOpacity={0.85}
      >
        <Image
          source={{ uri: item.uri }}
          style={styles.photo}
          resizeMode="cover"
        />
      </TouchableOpacity>
    );
  }

  if (selectedPhoto) {
    return (
      <View style={styles.viewer}>
        <View style={styles.viewerHeader}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setSelectedPhoto(null)}
          >
            <Text style={styles.viewerBack}>← VOLTAR</Text>
          </TouchableOpacity>

          <Text style={styles.viewerNumber}>POSE / FOTO</Text>
        </View>

        <View style={styles.fullImageContainer}>
          <Image
            source={{ uri: selectedPhoto.uri }}
            style={styles.fullImage}
            resizeMode="contain"
          />
        </View>

        <View style={styles.viewerActions}>
          {selectedPhoto.source === 'posel' && (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleSaveToPhone}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color={colors.onAccent} />
              ) : (
                <Text style={styles.actionButtonText}>
                  SALVAR NO CELULAR
                </Text>
              )}
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleShare}
          >
            <Text style={styles.actionButtonText}>
              COMPARTILHAR
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const currentPhotos =
    activeTab === 'posel' ? photos : phonePhotos;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onBack}
        >
          <Text style={styles.back}>← VOLTAR</Text>
        </TouchableOpacity>

      </View>

      <View style={styles.titleArea}>
        <Text style={styles.eyebrow}>YOUR MOMENTS</Text>
        <Text style={styles.title}>Galeria.</Text>
        <Text style={styles.description}>
          Suas fotografias, guardadas aqui.
        </Text>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'phone' && styles.activeTab,
          ]}
          onPress={() => changeTab('phone')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'phone' && styles.activeTabText,
            ]}
          >
            SUA GALERIA
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'posel' && styles.activeTab,
          ]}
          onPress={() => changeTab('posel')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'posel' && styles.activeTabText,
            ]}
          >
            POSE
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator
          color={colors.accent}
          style={styles.loader}
        />
      ) : currentPhotos.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>
            {activeTab === 'posel'
              ? 'Ainda não há fotos.'
              : 'Sua galeria está vazia.'}
          </Text>

          <Text style={styles.emptyText}>
            {activeTab === 'posel'
              ? 'Suas capturas feitas na POSE aparecerão aqui.'
              : 'As fotos do seu celular aparecerão aqui.'}
          </Text>
        </View>
      ) : (
        <FlatList
          key={activeTab}
          data={currentPhotos}
          renderItem={renderPhoto}
          keyExtractor={(item) =>
            String(item.id || item.assetId || item.uri)
          }
          numColumns={2}
          contentContainerStyle={styles.grid}
          showsVerticalScrollIndicator={false}
        />
      )}

      <TouchableOpacity
        style={styles.cameraFab}
        onPress={onBack}
        activeOpacity={0.8}
        accessibilityLabel="Abrir câmera"
      >
        <MaterialCommunityIcons
          name="camera-outline"
          size={28}
          color={colors.bone}
        />
      </TouchableOpacity>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.bone,
      paddingHorizontal: 24,
      paddingTop: 60,
    },

    cameraFab: {
      position: 'absolute',
      bottom: 32,
      right: 24,
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: colors.ink,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#000',
      shadowOpacity: 0.25,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 6,
    },

    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },

    backButton: {
    minWidth: 110,
    minHeight: 52,
    paddingHorizontal: 8,
    justifyContent: 'center',
    alignItems: 'flex-start',
    },

    back: {
    fontFamily: 'GeistMedium',
    fontSize: 13,
    letterSpacing: 1.5,
    color: colors.ink,
    },

    number: {
      fontFamily: 'GeistMono',
      fontSize: 10,
      color: colors.stone,
    },

    titleArea: {
      marginTop: 45,
      marginBottom: 25,
    },

    eyebrow: {
      fontFamily: 'GeistMedium',
      fontSize: 10,
      letterSpacing: 2,
      color: colors.accent,
    },

    title: {
      fontFamily: 'InstrumentSerif',
      fontSize: 48,
      color: colors.ink,
      marginTop: 5,
    },

    description: {
      fontFamily: 'Geist',
      fontSize: 13,
      color: colors.stone,
      marginTop: 5,
    },

    tabs: {
      flexDirection: 'row',
      borderBottomWidth: 1,
      borderBottomColor: colors.sand,
      marginBottom: 15,
    },

    tab: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 14,
      borderBottomWidth: 2,
      borderBottomColor: 'transparent',
    },

    activeTab: {
      borderBottomColor: colors.accent,
    },

    tabText: {
      fontFamily: 'GeistMedium',
      fontSize: 10,
      letterSpacing: 1,
      color: colors.stone,
    },

    activeTabText: {
      color: colors.accent,
    },

    grid: {
      paddingBottom: 40,
    },

    photoContainer: {
      flex: 1,
      margin: 5,
      aspectRatio: 0.75,
      borderRadius: 12,
      overflow: 'hidden',
      backgroundColor: colors.sand,
    },

    photo: {
      width: '100%',
      height: '100%',
    },

    loader: {
      marginTop: 40,
    },

    empty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingBottom: 100,
    },

    emptyTitle: {
      fontFamily: 'InstrumentSerif',
      fontSize: 27,
      color: colors.ink,
    },

    emptyText: {
      fontFamily: 'Geist',
      fontSize: 12,
      color: colors.stone,
      marginTop: 8,
      textAlign: 'center',
    },

    viewer: {
      flex: 1,
      backgroundColor: colors.bone,
      paddingTop: 60,
      paddingBottom: 30,
      paddingHorizontal: 20,
    },

    viewerHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },

    viewerBack: {
      color: colors.ink,
      fontFamily: 'GeistMedium',
      fontSize: 11,
      letterSpacing: 1.5,
    },

    viewerNumber: {
      fontFamily: 'GeistMono',
      fontSize: 10,
      color: colors.stone,
    },

    fullImageContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      marginVertical: 20,
    },

    fullImage: {
      width: '100%',
      height: '100%',
    },

    viewerActions: {
      gap: 12,
    },

    actionButton: {
      height: 48,
      borderRadius: 30,
      backgroundColor: colors.accent,
      justifyContent: 'center',
      alignItems: 'center',
    },

    actionButtonText: {
      color: colors.onAccent,
      fontFamily: 'GeistMedium',
      fontSize: 10,
      letterSpacing: 1.2,
    },
  });
}