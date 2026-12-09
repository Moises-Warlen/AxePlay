import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  StatusBar as RNStatusBar,
  Alert,
  Modal,
  Platform,
  ActivityIndicator,
  RefreshControl,
  FlatList,
  Dimensions,
  Share,
  KeyboardAvoidingView,
  Linking,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import * as ImagePicker from 'expo-image-picker';
import { useVideoPlayer, VideoView } from 'expo-video';

WebBrowser.maybeCompleteAuthSession();

/**
 * MYSTRA MOBILE v1.2 (ANDROID & iOS — REACT NATIVE + EXPO SDK 58)
 * Experiência TikTok completa: Feed vertical swipe (vídeos & fotos reais),
 * upload da galeria/câmera, comentários, seguir, compartilhar, presentes e Login Google.
 */
function normalizeApiUrl(raw?: string): string {
  const base = (raw || 'https://mystra-api.onrender.com/api').trim().replace(/\/+$/, '');
  return base.endsWith('/api') ? base : `${base}/api`;
}
const API_BASE = normalizeApiUrl(process.env.EXPO_PUBLIC_API_URL);

async function fetchJsonWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 25000): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    const text = await res.text();
    let parsed: any = {};
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch {
      parsed = { error: text };
    }
    if (!res.ok) {
      throw new Error(parsed?.error || `HTTP ${res.status}`);
    }
    return parsed;
  } finally {
    clearTimeout(timer);
  }
}
const GOOGLE_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ||
  '890925026078-jg6e84djaj6stjr3t1q95bttaqr74d7q.apps.googleusercontent.com';

const DISPLAY_FONT = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia',
});

const MYSTRA_LOGO = require('./assets/icon.png');
const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const FEED_ITEM_HEIGHT = Math.max(520, SCREEN_HEIGHT - 145);

type TabKey = 'feed' | 'communities' | 'create' | 'live' | 'market' | 'wallet' | 'admin';

function isStaffRole(role?: string): boolean {
  return ['OWNER', 'ADMIN', 'FINANCE', 'MODERATOR'].includes(role || '');
}

function TikTokVideoPlayer({
  uri,
  poster,
  isActive,
  isMuted,
}: {
  uri: string;
  poster?: string;
  isActive: boolean;
  isMuted: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = isMuted;
  });

  useEffect(() => {
    player.muted = isMuted;
  }, [isMuted, player]);

  useEffect(() => {
    try {
      if (isActive && !failed) {
        player.play();
      } else {
        player.pause();
      }
    } catch {
      // ignora erro de ciclo
    }
  }, [isActive, failed, player]);

  useEffect(() => {
    const sub = player.addListener('statusChange', (ev: any) => {
      if (ev?.status === 'error') {
        setFailed(true);
      }
    });
    return () => sub.remove();
  }, [player]);

  if (failed || !uri) {
    return (
      <Image
        source={{ uri: poster || 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600' }}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
      />
    );
  }

  return (
    <VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      nativeControls={false}
    />
  );
}

function MystraMobileContent() {
  const insets = useSafeAreaInsets();
  const topInset =
    Platform.OS === 'android' ? Math.max(insets.top, RNStatusBar.currentHeight || 28) : insets.top;
  const bottomInset = Math.max(insets.bottom, 10);

  const [activeTab, setActiveTab] = useState<TabKey>('feed');
  const [feedHeight, setFeedHeight] = useState<number>(FEED_ITEM_HEIGHT);
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [connectionState, setConnectionState] = useState<'connecting' | 'waking' | 'online' | 'error'>('connecting');
  const [connectionMessage, setConnectionMessage] = useState<string>('Conectando ao servidor MYSTRA...');
  const [showSlowNotice, setShowSlowNotice] = useState<boolean>(false);

  // Dados da plataforma
  const [posts, setPosts] = useState<any[]>([]);
  const [activeFeedIndex, setActiveFeedIndex] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [followedIds, setFollowedIds] = useState<Record<string, boolean>>({});
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState<string>('');

  const [lives, setLives] = useState<any[]>([]);
  const [gifts, setGifts] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [communities, setCommunities] = useState<any[]>([]);
  const [walletData, setWalletData] = useState<any>(null);
  const [adminDashboard, setAdminDashboard] = useState<any>(null);
  const [adminLoading, setAdminLoading] = useState<boolean>(false);
  const [adminUserFilter, setAdminUserFilter] = useState<'real' | 'all'>('all');
  const [adminSearch, setAdminSearch] = useState<string>('');
  const [adminUserPage, setAdminUserPage] = useState<number>(1);
  const [adminCatalog, setAdminCatalog] = useState<{ products: any[]; gifts: any[] }>({ products: [], gifts: [] });
  const [adminNewGiftName, setAdminNewGiftName] = useState<string>('');
  const [adminNewGiftEmoji, setAdminNewGiftEmoji] = useState<string>('🔮');
  const [adminNewGiftCoins, setAdminNewGiftCoins] = useState<string>('100');
  const [adminBulkPercent, setAdminBulkPercent] = useState<string>('15');
  const [marketSellOpen, setMarketSellOpen] = useState<boolean>(false);
  const [sellTitleMob, setSellTitleMob] = useState<string>('');
  const [sellPriceMob, setSellPriceMob] = useState<string>('59.90');

  // Modais e Formulários
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [emailOrUser, setEmailOrUser] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [displayName, setDisplayName] = useState<string>('');
  const [tradition, setTradition] = useState<string>('Universalista');
  const [authSubmitting, setAuthSubmitting] = useState<boolean>(false);

  const [selectedGiftTarget, setSelectedGiftTarget] = useState<{
    receiverId: string;
    receiverName: string;
    postId?: string;
    liveStreamId?: string;
  } | null>(null);

  // Publicar Vídeo ou Foto Real da Galeria
  const [pickedMedia, setPickedMedia] = useState<{
    uri: string;
    type: 'VIDEO' | 'IMAGE';
    base64?: string | null;
    mimeType: string;
    fileName: string;
  } | null>(null);
  const [uploadingPost, setUploadingPost] = useState<boolean>(false);
  const [pubCaption, setPubCaption] = useState<string>('');
  const [pubTradition, setPubTradition] = useState<string>('Umbanda & Candomblé');
  const [pixKeyInput, setPixKeyInput] = useState<string>('');
  const [payoutReais, setPayoutReais] = useState<string>('50');

  // Google OAuth nativo via Expo AuthSession
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'mystra' });
  const [, googleResponse, promptGoogleAsync] = AuthSession.useAuthRequest(
    {
      clientId: GOOGLE_CLIENT_ID,
      scopes: ['openid', 'profile', 'email'],
      responseType: AuthSession.ResponseType.Token,
      redirectUri,
    },
    {
      authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    }
  );

  useEffect(() => {
    loadPublicData();
  }, []);

  useEffect(() => {
    if (googleResponse?.type === 'success' && googleResponse.authentication?.accessToken) {
      completeGoogleSignIn(googleResponse.authentication.accessToken);
    }
  }, [googleResponse]);

  async function loadPublicData(isManualRetry = false) {
    if (isManualRetry) {
      setConnectionState('connecting');
      setConnectionMessage('Reconectando ao servidor MYSTRA...');
    }
    const slowTimer = setTimeout(() => {
      setShowSlowNotice(true);
      setConnectionState((prev) => (prev === 'online' ? prev : 'waking'));
      setConnectionMessage('Acordando servidor na nuvem... A 1ª conexão pode levar até 60s.');
    }, 4500);

    try {
      let feedRes: any = null;
      const maxAttempts = 4;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          if (attempt > 1) {
            setConnectionState('waking');
            setConnectionMessage(`Acordando servidor MYSTRA (tentativa ${attempt}/${maxAttempts})...`);
          }
          // Primeiro acorda o servidor com /feed (mais leve que 5 chamadas simultâneas no boot)
          feedRes = await fetchJsonWithTimeout(`${API_BASE}/feed`, {}, 25000);
          break;
        } catch (err) {
          if (attempt === maxAttempts) {
            throw err;
          }
          await new Promise((r) => setTimeout(r, 2000));
        }
      }

      if (feedRes?.posts) {
        setPosts(feedRes.posts);
      }
      setConnectionState('online');
      setConnectionMessage('Conectado à MYSTRA');
      setShowSlowNotice(false);
      setLoading(false);

      // Carrega os demais módulos em paralelo sem travar a abertura do Feed (Marketplace exige login)
      const [livesR, giftsR, commR] = await Promise.allSettled([
        fetchJsonWithTimeout(`${API_BASE}/lives`, {}, 20000),
        fetchJsonWithTimeout(`${API_BASE}/gifts`, {}, 20000),
        fetchJsonWithTimeout(`${API_BASE}/communities`, {}, 20000),
      ]);
      if (livesR.status === 'fulfilled') setLives(livesR.value.lives || []);
      if (giftsR.status === 'fulfilled') setGifts(giftsR.value.gifts || []);
      if (commR.status === 'fulfilled') setCommunities(commR.value.communities || []);
      if (token) {
        loadMarketplaceData(token);
      } else {
        setProducts([]);
      }
    } catch (err) {
      console.warn('Falha ao conectar com API MYSTRA:', err);
      setConnectionState('error');
      setConnectionMessage('Não foi possível conectar ao servidor agora.');
    } finally {
      clearTimeout(slowTimer);
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function loadUserWallet(activeToken = token) {
    if (!activeToken) return;
    try {
      const res = await fetch(`${API_BASE}/wallet/me`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setWalletData(data.wallet);
      }
    } catch {
      // silencioso
    }
  }

  async function loadMarketplaceData(activeToken = token) {
    if (!activeToken) {
      setProducts([]);
      return;
    }
    try {
      const data = await fetchJsonWithTimeout(
        `${API_BASE}/marketplace/products`,
        { headers: { Authorization: `Bearer ${activeToken}` } },
        20000
      );
      setProducts(data.products || []);
    } catch {
      // silencioso
    }
  }

  async function loadAdminDashboard(activeToken = token) {
    if (!activeToken) return;
    setAdminLoading(true);
    try {
      const [dashRes, giftsRes, catRes] = await Promise.allSettled([
        fetchJsonWithTimeout(`${API_BASE}/admin/dashboard`, { headers: { Authorization: `Bearer ${activeToken}` } }, 20000),
        fetchJsonWithTimeout(`${API_BASE}/admin/gifts`, { headers: { Authorization: `Bearer ${activeToken}` } }, 20000),
        fetchJsonWithTimeout(`${API_BASE}/admin/catalog`, { headers: { Authorization: `Bearer ${activeToken}` } }, 20000),
      ]);
      if (dashRes.status === 'fulfilled') setAdminDashboard(dashRes.value);
      setAdminCatalog({
        gifts: giftsRes.status === 'fulfilled' ? giftsRes.value.gifts || [] : [],
        products: catRes.status === 'fulfilled' ? catRes.value.products || [] : [],
      });
    } catch {
      // silencioso se não for admin
    } finally {
      setAdminLoading(false);
    }
  }

  async function handleAdminManageUser(userId: string, body: Record<string, any>, successMsg: string) {
    if (!token) return;
    try {
      await fetchJsonWithTimeout(
        `${API_BASE}/admin/users/${userId}/manage`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(body),
        },
        20000
      );
      Alert.alert('Admin MYSTRA', successMsg);
      loadAdminDashboard(token);
    } catch (err: any) {
      Alert.alert('Erro Admin', err?.message || 'Não foi possível atualizar o usuário.');
    }
  }

  async function completeGoogleSignIn(accessToken: string) {
    setAuthSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        Alert.alert('Erro Google', data.error || 'Falha na autenticação Google.');
        return;
      }
      setToken(data.token);
      setCurrentUser(data.user);
      setWalletData(data.user.wallet);
      setAuthModalOpen(false);
      loadMarketplaceData(data.token);
      if (isStaffRole(data.user?.role)) {
        loadAdminDashboard(data.token);
        setActiveTab('admin');
      }
      Alert.alert(
        'Bem-vindo(a) à MYSTRA',
        data.isNewUser
          ? 'Conta Google criada! Você ganhou +100 Mystra Coins.'
          : `Olá novamente, ${data.user.displayName}!`
      );
    } catch {
      Alert.alert('Erro de conexão', 'Aguarde alguns segundos e tente novamente.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handlePressGoogle() {
    await promptGoogleAsync();
  }

  async function handleEmailAuth() {
    if (!emailOrUser.trim() || !password.trim()) {
      Alert.alert('Campos obrigatórios', 'Informe seu e-mail/usuário e senha.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        authMode === 'login'
          ? { identifier: emailOrUser.trim(), password }
          : {
              email: emailOrUser.trim(),
              username: emailOrUser.trim().split('@')[0],
              password,
              displayName: displayName.trim() || 'Iniciado MYSTRA',
              tradition: tradition.trim() || 'Universalista',
              isCreator: true,
            };

      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        Alert.alert('Atenção', data.error || 'Não foi possível autenticar.');
        return;
      }
      setToken(data.token);
      setCurrentUser(data.user);
      setWalletData(data.user.wallet);
      setPixKeyInput(data.user.pixKey || '');
      setAuthModalOpen(false);
      setPassword('');
      loadMarketplaceData(data.token);
      const staff = isStaffRole(data.user?.role);
      if (staff) {
        loadAdminDashboard(data.token);
        setActiveTab('admin');
      }
      Alert.alert(
        staff ? 'Modo Administrador Ativo' : authMode === 'login' ? 'Sessão Iniciada' : 'Conta Criada',
        staff
          ? `Bem-vindo(a), ${data.user.displayName} (${data.user.role}). Painel Administrativo liberado!`
          : `Bem-vindo(a) à MYSTRA, ${data.user.displayName}!`
      );
    } catch {
      Alert.alert('Erro de conexão', 'Aguarde alguns segundos (servidor acordando) e tente novamente.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  function handleLogout() {
    setToken(null);
    setCurrentUser(null);
    setWalletData(null);
    setAdminDashboard(null);
    setProducts([]);
    if (activeTab === 'admin') setActiveTab('feed');
    Alert.alert('Sessão encerrada', 'Você saiu da sua conta MYSTRA.');
  }

  async function handleLikePost(postId: string) {
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/posts/${postId}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setLikedIds((prev) => ({ ...prev, [postId]: Boolean(data.liked) }));
        loadPublicData();
      }
    } catch {
      Alert.alert('Erro de conexão', 'Não foi possível curtir agora. Tente novamente.');
    }
  }

  async function handleFollowCreator(authorId: string, authorName: string) {
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/users/${authorId}/follow`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setFollowedIds((prev) => ({ ...prev, [authorId]: Boolean(data.following) }));
        Alert.alert('MYSTRA', data.following ? `Você agora segue ${authorName}` : `Deixou de seguir ${authorName}`);
      }
    } catch {
      Alert.alert('Erro de conexão', 'Não foi possível atualizar o seguidor agora.');
    }
  }

  async function handleAddComment() {
    if (!token || !commentsPostId) {
      setAuthModalOpen(true);
      return;
    }
    if (!commentText.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/posts/${commentsPostId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content: commentText.trim() }),
      });
      if (res.ok) {
        setCommentText('');
        loadPublicData();
      } else {
        Alert.alert('Aviso', 'Não foi possível publicar o comentário.');
      }
    } catch {
      Alert.alert('Erro de conexão', 'Falha ao enviar comentário.');
    }
  }

  async function handleSharePost(post: any) {
    try {
      await fetch(`${API_BASE}/posts/${post.id}/share`, { method: 'POST' });
      await Share.share({
        message: `${post.caption}\n\nVeja na MYSTRA: https://mystra-psi.vercel.app/?video=${post.id}`,
      });
      loadPublicData();
    } catch {
      // cancelado pelo usuário
    }
  }

  async function handlePickMedia(mode: 'gallery' | 'camera', mediaKind: 'VIDEO' | 'IMAGE') {
    const perm =
      mode === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!perm.granted) {
      Alert.alert('Permissão necessária', 'Autorize o acesso à galeria/câmera para publicar fotos e vídeos.');
      return;
    }

    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: mediaKind === 'VIDEO' ? ['videos'] : ['images'],
      allowsEditing: mediaKind === 'IMAGE',
      quality: 0.75,
      base64: true,
      videoMaxDuration: 60,
    };

    const result =
      mode === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);

    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    const mimeType =
      asset.mimeType || (mediaKind === 'VIDEO' ? 'video/mp4' : 'image/jpeg');

    let base64Data = asset.base64;
    if (!base64Data) {
      // Lê URI local como base64 via fetch + FileReader para vídeos grandes
      const blob = await fetch(asset.uri).then((r) => r.blob());
      if (blob.size > 16 * 1024 * 1024) {
        Alert.alert('Vídeo muito grande', 'Escolha um vídeo curto de até 16 MB.');
        return;
      }
      base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    }

    setPickedMedia({
      uri: asset.uri,
      type: mediaKind,
      base64: base64Data,
      mimeType,
      fileName: asset.fileName || `mystra_${Date.now()}.${mediaKind === 'VIDEO' ? 'mp4' : 'jpg'}`,
    });
  }

  async function sendVirtualGift(gift: any) {
    if (!token || !selectedGiftTarget) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/gifts/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          giftCode: gift.code,
          receiverId: selectedGiftTarget.receiverId,
          postId: selectedGiftTarget.postId,
          liveStreamId: selectedGiftTarget.liveStreamId,
          quantity: 1,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.updatedSenderWallet) {
          setWalletData(data.updatedSenderWallet);
        }
        Alert.alert(
          `${gift.name} Enviado`,
          `Criador recebeu R$ ${(data.commissionCalc.creatorNetAmountCents / 100).toFixed(2)} líquidos (Comissão MYSTRA: R$ ${(data.commissionCalc.platformCommissionCents / 100).toFixed(2)}).`
        );
        setSelectedGiftTarget(null);
        loadPublicData();
      } else {
        Alert.alert('Atenção', data.error || 'Não foi possível enviar o presente.');
      }
    } catch {
      Alert.alert('Erro de conexão', 'Não foi possível enviar o presente agora.');
    }
  }

  async function handlePublish() {
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    if (!pickedMedia?.base64) {
      Alert.alert('Mídia obrigatória', 'Escolha um vídeo ou foto da sua galeria antes de publicar.');
      return;
    }
    if (!pubCaption.trim()) {
      Alert.alert('Legenda obrigatória', 'Escreva a mensagem ou #hashtags da sua publicação.');
      return;
    }

    setUploadingPost(true);
    try {
      const uploadRes = await fetch(`${API_BASE}/media/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          dataBase64: pickedMedia.base64,
          mimeType: pickedMedia.mimeType,
          fileName: pickedMedia.fileName,
        }),
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) {
        Alert.alert('Erro no upload', uploadData.error || 'Não foi possível enviar o arquivo.');
        return;
      }

      const res = await fetch(`${API_BASE}/posts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          caption: pubCaption.trim(),
          mediaType: uploadData.mediaType,
          videoUrl: uploadData.mediaType === 'VIDEO' ? uploadData.url : null,
          thumbnailUrl: uploadData.mediaType === 'IMAGE' ? uploadData.url : undefined,
          traditionTag: pubTradition,
          visibility: 'PUBLIC',
        }),
      });
      if (res.ok) {
        setPubCaption('');
        setPickedMedia(null);
        Alert.alert('Publicado!', 'Seu vídeo/foto já está no Feed da MYSTRA!');
        setActiveTab('feed');
        setActiveFeedIndex(0);
        loadPublicData();
      }
    } catch {
      Alert.alert('Erro', 'Falha de conexão durante o envio.');
    } finally {
      setUploadingPost(false);
    }
  }

  async function handleBuyCoins(coinsAmount: number) {
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    const res = await fetch(`${API_BASE}/wallet/buy-coins`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ coinsAmount, paymentMethod: 'PIX' }),
    });
    const data = await res.json();
    if (res.ok) {
      setWalletData(data.wallet);
      Alert.alert('Moedas Adicionadas', `+${coinsAmount} Mystra Coins creditadas na sua carteira.`);
    }
  }

  async function handleRequestPayout() {
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    const amountCents = Math.round((parseFloat(payoutReais) || 0) * 100);
    const res = await fetch(`${API_BASE}/wallet/payout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ amountCents, pixKey: pixKeyInput, pixKeyType: 'EMAIL' }),
    });
    const data = await res.json();
    if (res.ok) {
      setWalletData(data.wallet);
      Alert.alert('Saque Solicitado', `Repasse Pix de R$ ${(amountCents / 100).toFixed(2)} enviado para aprovação.`);
    } else {
      Alert.alert('Aviso', data.error || 'Erro ao solicitar saque.');
    }
  }

  const activeCommentsPost = posts.find((p) => p.id === commentsPostId);

  return (
    <View style={styles.container}>
      <RNStatusBar barStyle="light-content" />

      {/* CABEÇALHO MÍSTICO LUXURY MYSTRA (COM ESPAÇO SEGURO PARA RELÓGIO E SINAL) */}
      <View style={[styles.header, { paddingTop: topInset + 10 }]}>
        <View style={[styles.brandRow, { flexShrink: 1 }]}>
          <Image source={MYSTRA_LOGO} style={styles.brandIcon} />
          <View style={{ flexShrink: 1 }}>
            <Text style={styles.logoText} numberOfLines={1}>MYSTRA</Text>
            <Text style={styles.logoSub} numberOfLines={1}>SANTUÁRIO SOCIAL</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          {activeTab === 'feed' && (
            <TouchableOpacity
              style={styles.muteBtn}
              onPress={() => setIsMuted((m) => !m)}
            >
              <Ionicons
                name={isMuted ? 'volume-mute-outline' : 'volume-high-outline'}
                size={18}
                color="#F5D061"
              />
            </TouchableOpacity>
          )}
          {currentUser ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {isStaffRole(currentUser.role) && (
                <TouchableOpacity
                  style={styles.goldButtonSmall}
                  onPress={() => {
                    loadAdminDashboard();
                    setActiveTab('admin');
                  }}
                >
                  <Ionicons name="shield-checkmark" size={14} color="#06040A" />
                  <Text style={styles.goldButtonText}>ADMIN</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.coinPill} onPress={() => setActiveTab('wallet')}>
                <Ionicons name="sparkles-outline" size={14} color="#F5D061" />
                <Text style={styles.coinBadge}>{walletData?.coinBalance ?? currentUser.wallet?.coinBalance ?? 0}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.goldButtonSmall} onPress={() => setAuthModalOpen(true)}>
              <Ionicons name="person-outline" size={14} color="#06040A" />
              <Text style={styles.goldButtonText}>Entrar</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* CONTEÚDO PRINCIPAL */}
      {connectionState === 'error' && !loading && (
        <TouchableOpacity
          style={styles.offlineBanner}
          onPress={() => {
            setLoading(true);
            loadPublicData(true);
          }}
        >
          <Ionicons name="cloud-offline-outline" size={16} color="#F5D061" />
          <Text style={styles.offlineBannerText}>
            Servidor offline ou iniciando. Toque aqui para reconectar.
          </Text>
        </TouchableOpacity>
      )}
      {loading ? (
        <View style={styles.loaderCenter}>
          <Image source={MYSTRA_LOGO} style={styles.splashLogo} />
          <Text style={styles.splashTitle}>MYSTRA</Text>
          <ActivityIndicator color="#D4AF37" size="large" style={{ marginTop: 18 }} />
          <Text style={[styles.loaderHint, { textAlign: 'center' }]}>{connectionMessage}</Text>
          {showSlowNotice && (
            <View style={{ marginTop: 22, gap: 10, alignItems: 'center' }}>
              <TouchableOpacity
                style={styles.goldButtonSmall}
                onPress={() => loadPublicData(true)}
              >
                <Ionicons name="refresh-outline" size={15} color="#06040A" />
                <Text style={styles.goldButtonText}>Tentar Agora</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ paddingVertical: 8, paddingHorizontal: 14 }}
                onPress={() => setLoading(false)}
              >
                <Text style={{ color: '#C6BCD8', fontSize: 12, textDecorationLine: 'underline' }}>
                  Entrar no App mesmo assim
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ) : activeTab === 'feed' ? (
        /* FEED VERTICAL TELA CHEIA ESTILO TIKTOK (SWIPE VERTICAL REAL + VÍDEOS & FOTOS) */
        <View
          style={{ flex: 1 }}
          onLayout={(e) => {
            const h = Math.floor(e.nativeEvent.layout.height);
            if (h > 240 && Math.abs(h - feedHeight) > 2) {
              setFeedHeight(h);
            }
          }}
        >
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          snapToAlignment="start"
          decelerationRate="fast"
          getItemLayout={(_, index) => ({
            length: feedHeight,
            offset: feedHeight * index,
            index,
          })}
          onMomentumScrollEnd={(e) => {
            const idx = Math.round(e.nativeEvent.contentOffset.y / feedHeight);
            setActiveFeedIndex(idx);
          }}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadPublicData(true);
          }}
          ListEmptyComponent={
            <View style={[styles.loaderCenter, { height: feedHeight }]}>
              <Ionicons name="planet-outline" size={44} color="#D4AF37" />
              <Text style={[styles.cardTitle, { marginTop: 14, textAlign: 'center' }]}>
                {connectionState === 'error'
                  ? 'Servidor acordando ou sem internet'
                  : 'Nenhum vídeo carregado ainda'}
              </Text>
              <Text style={[styles.cardSub, { textAlign: 'center', marginTop: 6, marginBottom: 18 }]}>
                O servidor gratuito hiberna após 15 min sem uso e leva ~45–60s para ligar na 1ª abertura.
              </Text>
              <TouchableOpacity
                style={styles.goldPrimaryBtn}
                onPress={() => {
                  setLoading(true);
                  loadPublicData(true);
                }}
              >
                <Ionicons name="refresh-outline" size={16} color="#06040A" />
                <Text style={styles.goldPrimaryBtnText}>Conectar ao Servidor Agora</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item: post, index }) => (
            <View style={[styles.tikTokSlide, { height: feedHeight }]}>
              {post.mediaType === 'IMAGE' || !post.videoUrl ? (
                <Image
                  source={{ uri: post.thumbnailUrl || post.videoUrl }}
                  style={StyleSheet.absoluteFill}
                  resizeMode="cover"
                />
              ) : (
                <TikTokVideoPlayer
                  uri={post.videoUrl}
                  poster={post.thumbnailUrl}
                  isActive={activeTab === 'feed' && index === activeFeedIndex}
                  isMuted={isMuted}
                />
              )}

              {/* Gradiente escuro nas bordas para leitura perfeita */}
              <View style={styles.topOverlayBar}>
                <View style={styles.forYouPill}>
                  <Text style={styles.forYouText}>Para Você</Text>
                </View>
                <View style={styles.traditionPill}>
                  <Ionicons name="moon-outline" size={11} color="#F5D061" />
                  <Text style={styles.traditionBadgeText}>{post.traditionTag}</Text>
                </View>
              </View>

              {/* Coluna Direita de Ações estilo TikTok */}
              <View style={styles.rightActionRail}>
                <TouchableOpacity
                  style={styles.avatarFollowWrap}
                  onPress={() => handleFollowCreator(post.author.id, post.author.displayName)}
                >
                  <Image
                    source={{
                      uri:
                        post.author?.avatarUrl ||
                        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100',
                    }}
                    style={styles.railAvatar}
                  />
                  <View
                    style={[
                      styles.followBadgePlus,
                      followedIds[post.author.id] && { backgroundColor: '#10B981' },
                    ]}
                  >
                    <Ionicons
                      name={followedIds[post.author.id] ? 'checkmark' : 'add'}
                      size={13}
                      color="#FFF"
                    />
                  </View>
                </TouchableOpacity>

                <TouchableOpacity style={styles.railBtn} onPress={() => handleLikePost(post.id)}>
                  <Ionicons
                    name={likedIds[post.id] ? 'heart' : 'heart-outline'}
                    size={30}
                    color={likedIds[post.id] ? '#F43F5E' : '#FFFFFF'}
                  />
                  <Text style={styles.railCount}>{post.likesCount}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.railBtn} onPress={() => setCommentsPostId(post.id)}>
                  <Ionicons name="chatbubble-ellipses-outline" size={28} color="#FFFFFF" />
                  <Text style={styles.railCount}>{post.commentsCount}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.railBtn}
                  onPress={() =>
                    setSelectedGiftTarget({
                      receiverId: post.author.id,
                      receiverName: post.author.displayName,
                      postId: post.id,
                    })
                  }
                >
                  <View style={styles.railGiftCircle}>
                    <Ionicons name="gift" size={22} color="#06040A" />
                  </View>
                  <Text style={[styles.railCount, { color: '#F5D061' }]}>{post.giftsTotalCoins}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.railBtn} onPress={() => handleSharePost(post)}>
                  <Ionicons name="arrow-redo-outline" size={27} color="#FFFFFF" />
                  <Text style={styles.railCount}>{post.sharesCount || 0}</Text>
                </TouchableOpacity>
              </View>

              {/* Legenda Inferior */}
              <View style={styles.bottomCaptionOverlay}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Text style={styles.overlayAuthor}>@{post.author?.username}</Text>
                  {post.author?.isVerified && <Ionicons name="checkmark-circle" size={14} color="#D4AF37" />}
                </View>
                <Text style={styles.overlayCaption} numberOfLines={3}>
                  {post.caption}
                </Text>
              </View>
            </View>
          )}
        />
        </View>
      ) : (
        <ScrollView
          style={styles.content}
          contentContainerStyle={{ paddingBottom: 28 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor="#D4AF37"
              onRefresh={() => {
                setRefreshing(true);
                loadPublicData();
                loadUserWallet();
              }}
            />
          }
        >
          {/* ABA 2: MYSTRA LIVE */}
          {activeTab === 'live' && (
            <View>
              <Text style={styles.sectionTitle}>MYSTRA LIVE</Text>
              <Text style={styles.sectionSub}>Transmissões ao vivo em andamento</Text>
              {lives.map((live) => (
                <View key={live.id} style={styles.card}>
                  <View style={styles.liveHeaderRow}>
                    <View style={styles.livePill}>
                      <View style={styles.liveDot} />
                      <Text style={styles.livePillText}>AO VIVO</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Ionicons name="eye-outline" size={14} color="#F5D061" />
                      <Text style={styles.cardSubInline}>{live.viewerCountCurrent} assistindo</Text>
                    </View>
                  </View>
                  <Text style={styles.cardTitle}>{live.title}</Text>
                  <Text style={styles.cardSub}>
                    {live.host?.displayName} • {live.tradition}
                  </Text>
                  <TouchableOpacity
                    style={[styles.goldPrimaryBtn, { marginTop: 12 }]}
                    onPress={() =>
                      setSelectedGiftTarget({
                        receiverId: live.host.id,
                        receiverName: live.host.displayName,
                        liveStreamId: live.id,
                      })
                    }
                  >
                    <Ionicons name="gift-outline" size={16} color="#06040A" />
                    <Text style={styles.goldPrimaryBtnText}>Enviar Presente na Live</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {/* ABA 3: COMUNIDADES */}
          {activeTab === 'communities' && (
            <View>
              <Text style={styles.sectionTitle}>Comunidades</Text>
              <Text style={styles.sectionSub}>Todas as vertentes com respeito universal</Text>
              {communities.map((comm) => (
                <View key={comm.id} style={styles.card}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={styles.commIconBox}>
                      <Ionicons name="compass-outline" size={22} color="#D4AF37" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.traditionMini}>{comm.tradition}</Text>
                      <Text style={styles.cardTitle}>{comm.name}</Text>
                      <Text style={styles.cardSub}>{comm.membersCount} membros ativos</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* ABA 4: PUBLICAR VÍDEO OU FOTO REAL (GALERIA OU CÂMERA) */}
          {activeTab === 'create' && (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Criar Publicação</Text>
              <Text style={styles.sectionSub}>Escolha um vídeo ou foto da galeria ou grave na hora</Text>

              <View style={styles.pickerRow}>
                <TouchableOpacity
                  style={styles.pickerBtn}
                  onPress={() => handlePickMedia('gallery', 'VIDEO')}
                >
                  <Ionicons name="videocam-outline" size={20} color="#F5D061" />
                  <Text style={styles.pickerBtnText}>Vídeo da Galeria</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.pickerBtn}
                  onPress={() => handlePickMedia('gallery', 'IMAGE')}
                >
                  <Ionicons name="image-outline" size={20} color="#F5D061" />
                  <Text style={styles.pickerBtnText}>Foto da Galeria</Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.pickerRow, { marginTop: 8 }]}>
                <TouchableOpacity
                  style={styles.pickerBtn}
                  onPress={() => handlePickMedia('camera', 'VIDEO')}
                >
                  <Ionicons name="camera-outline" size={18} color="#C6BCD8" />
                  <Text style={styles.pickerBtnText}>Gravar Vídeo</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.pickerBtn}
                  onPress={() => handlePickMedia('camera', 'IMAGE')}
                >
                  <Ionicons name="aperture-outline" size={18} color="#C6BCD8" />
                  <Text style={styles.pickerBtnText}>Tirar Foto</Text>
                </TouchableOpacity>
              </View>

              {pickedMedia && (
                <View style={styles.previewBox}>
                  {pickedMedia.type === 'IMAGE' ? (
                    <Image source={{ uri: pickedMedia.uri }} style={styles.previewImg} resizeMode="cover" />
                  ) : (
                    <View style={styles.videoReadyTag}>
                      <Ionicons name="checkmark-circle" size={22} color="#34D399" />
                      <Text style={{ color: '#34D399', fontWeight: '700', fontSize: 13 }}>
                        Vídeo pronto: {pickedMedia.fileName}
                      </Text>
                    </View>
                  )}
                </View>
              )}

              <Text style={styles.inputLabel}>Legenda e #Hashtags</Text>
              <TextInput
                value={pubCaption}
                onChangeText={setPubCaption}
                placeholder="Escreva sua mensagem espiritual..."
                placeholderTextColor="#7A6E94"
                multiline
                numberOfLines={4}
                style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
              />

              <Text style={styles.inputLabel}>Tradição / Vertente</Text>
              <TextInput
                value={pubTradition}
                onChangeText={setPubTradition}
                placeholder="Umbanda, Quimbanda, Bruxaria, Tarot..."
                placeholderTextColor="#7A6E94"
                style={styles.input}
              />

              <TouchableOpacity
                style={[styles.goldPrimaryBtn, { marginTop: 16 }]}
                onPress={handlePublish}
                disabled={uploadingPost}
              >
                <Ionicons name="send-outline" size={16} color="#06040A" />
                <Text style={styles.goldPrimaryBtnText}>
                  {uploadingPost ? 'Enviando para MYSTRA...' : 'Publicar no Feed MYSTRA'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ABA 5: MARKETPLACE (EXIGE CONTA CADASTRADA E É ABERTO PARA TODOS COMPRAREM/VENDEREM) */}
          {activeTab === 'market' && (
            <View>
              <Text style={styles.sectionTitle}>Marketplace & Oráculos</Text>
              <Text style={styles.sectionSub}>
                Aberto a todos os membros cadastrados: compre e venda seus produtos com split automático MYSTRA.
              </Text>
              {!currentUser ? (
                <View style={styles.card}>
                  <Ionicons name="lock-closed-outline" size={32} color="#F5D061" style={{ marginBottom: 8 }} />
                  <Text style={styles.cardTitle}>Exclusivo para Contas Cadastradas</Text>
                  <Text style={styles.cardSub}>
                    Entre ou crie sua conta gratuita para comprar ou anunciar produtos no Marketplace MYSTRA.
                  </Text>
                  <TouchableOpacity
                    style={[styles.goldPrimaryBtn, { marginTop: 14 }]}
                    onPress={() => setAuthModalOpen(true)}
                  >
                    <Ionicons name="log-in-outline" size={18} color="#06040A" />
                    <Text style={styles.goldPrimaryBtnText}>Entrar ou Criar Conta</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <TouchableOpacity
                    style={[styles.goldPrimaryBtn, { marginBottom: 14 }]}
                    onPress={() => setMarketSellOpen((v) => !v)}
                  >
                    <Ionicons name="add-circle-outline" size={18} color="#06040A" />
                    <Text style={styles.goldPrimaryBtnText}>
                      {marketSellOpen ? 'Fechar Anúncio' : '+ Anunciar Produto para Vender'}
                    </Text>
                  </TouchableOpacity>

                  {marketSellOpen && (
                    <View style={styles.card}>
                      <Text style={styles.cardTitle}>Anunciar Novo Produto</Text>
                      <Text style={styles.inputLabel}>Título do Produto</Text>
                      <TextInput
                        value={sellTitleMob}
                        onChangeText={setSellTitleMob}
                        placeholder="Ex: Baralho Tarot Dourado, Vela Ritual..."
                        placeholderTextColor="#7A6E94"
                        style={styles.input}
                      />
                      <Text style={styles.inputLabel}>Preço (R$)</Text>
                      <TextInput
                        value={sellPriceMob}
                        onChangeText={setSellPriceMob}
                        keyboardType="numeric"
                        style={styles.input}
                      />
                      <TouchableOpacity
                        style={styles.goldPrimaryBtn}
                        onPress={async () => {
                          if (!sellTitleMob.trim()) {
                            Alert.alert('Aviso', 'Informe o título do produto.');
                            return;
                          }
                          const priceCents = Math.round((parseFloat(sellPriceMob) || 1) * 100);
                          try {
                            await fetchJsonWithTimeout(
                              `${API_BASE}/marketplace/products`,
                              {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                body: JSON.stringify({ title: sellTitleMob.trim(), priceCents }),
                              },
                              20000
                            );
                            setSellTitleMob('');
                            setMarketSellOpen(false);
                            Alert.alert('Publicado!', 'Seu item já está disponível no Marketplace!');
                            loadMarketplaceData();
                          } catch (err: any) {
                            Alert.alert('Erro', err?.message || 'Não foi possível anunciar.');
                          }
                        }}
                      >
                        <Text style={styles.goldPrimaryBtnText}>Publicar na Loja</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {products.map((prod) => (
                    <View key={prod.id} style={styles.card}>
                      <Text style={styles.traditionMini}>{prod.category}</Text>
                      <Text style={styles.cardTitle}>{prod.title}</Text>
                      <Text style={styles.cardSub}>
                        @{prod.seller?.username || 'mystra'} • {prod.tradition}
                      </Text>
                      <View style={styles.marketFooter}>
                        <Text style={styles.goldPrice}>R$ {(prod.priceCents / 100).toFixed(2)}</Text>
                        <TouchableOpacity
                          style={styles.outlineGoldBtn}
                          onPress={async () => {
                            if (!token) {
                              setAuthModalOpen(true);
                              return;
                            }
                            const res = await fetch(`${API_BASE}/marketplace/orders`, {
                              method: 'POST',
                              headers: {
                                'Content-Type': 'application/json',
                                Authorization: `Bearer ${token}`,
                              },
                              body: JSON.stringify({ productId: prod.id, quantity: 1, paymentMethod: 'PIX' }),
                            });
                            const data = await res.json();
                            if (res.ok) {
                              Alert.alert(
                                'Pedido Confirmado',
                                `Compra registrada! Comissão MYSTRA calculada automaticamente: R$ ${(data.commissionBreakdown.platformCommissionCents / 100).toFixed(2)}.`
                              );
                            } else {
                              Alert.alert('Aviso', data.error || 'Erro ao comprar.');
                            }
                          }}
                        >
                          <Text style={styles.outlineGoldBtnText}>Comprar</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </>
              )}
            </View>
          )}

          {/* ABA 6: CARTEIRA & PERFIL */}
          {activeTab === 'wallet' && (
            <View>
              <Text style={styles.sectionTitle}>Perfil & Carteira</Text>
              {!currentUser ? (
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Entre na sua conta MYSTRA</Text>
                  <Text style={styles.cardSub}>
                    Acesse suas Mystra Coins, publique conteúdos, receba presentes e solicite saques via Pix.
                  </Text>
                  <TouchableOpacity
                    style={[styles.goldPrimaryBtn, { marginTop: 16 }]}
                    onPress={() => setAuthModalOpen(true)}
                  >
                    <Ionicons name="log-in-outline" size={18} color="#06040A" />
                    <Text style={styles.goldPrimaryBtnText}>Entrar ou Criar Conta</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  {isStaffRole(currentUser.role) && (
                    <TouchableOpacity
                      style={[styles.card, { borderColor: '#D4AF37', backgroundColor: '#1B102E' }]}
                      onPress={() => {
                        loadAdminDashboard();
                        setActiveTab('admin');
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.traditionMini}>MODO ADMINISTRADOR ({currentUser.role})</Text>
                          <Text style={styles.cardTitle}>Abrir Painel Admin &amp; Usuários</Text>
                          <Text style={styles.cardSub}>
                            Veja contas reais cadastradas, aprove KYC/verificação e consulte receita da plataforma.
                          </Text>
                        </View>
                        <Ionicons name="shield-checkmark" size={28} color="#F5D061" />
                      </View>
                    </TouchableOpacity>
                  )}
                  <View style={styles.card}>
                    <View style={styles.authorRow}>
                      <View style={styles.commIconBox}>
                        <Ionicons name="person-outline" size={22} color="#D4AF37" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>{currentUser.displayName}</Text>
                        <Text style={styles.cardSub}>
                          @{currentUser.username} • {currentUser.tradition}
                        </Text>
                      </View>
                      <TouchableOpacity onPress={handleLogout} style={{ padding: 6 }}>
                        <Ionicons name="log-out-outline" size={22} color="#F43F5E" />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.walletGrid}>
                      <View style={styles.walletBox}>
                        <Text style={styles.walletLabel}>MYSTRA COINS</Text>
                        <Text style={styles.walletGoldValue}>{walletData?.coinBalance || 0}</Text>
                      </View>
                      <View style={styles.walletBox}>
                        <Text style={styles.walletLabel}>DISPONÍVEL PIX</Text>
                        <Text style={styles.walletGreenValue}>
                          R$ {((walletData?.availableBalanceCents || 0) / 100).toFixed(2)}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      style={[styles.outlineGoldBtn, { marginTop: 12, alignItems: 'center', paddingVertical: 10 }]}
                      onPress={() => handleBuyCoins(500)}
                    >
                      <Text style={styles.outlineGoldBtnText}>+ Recarregar 500 Mystra Coins (R$ 50,00)</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.card}>
                    <Text style={styles.cardTitle}>Solicitar Saque via Pix</Text>
                    <Text style={styles.inputLabel}>Valor em Reais (Mín. R$ 20,00)</Text>
                    <TextInput
                      value={payoutReais}
                      onChangeText={setPayoutReais}
                      keyboardType="numeric"
                      style={styles.input}
                    />
                    <Text style={styles.inputLabel}>Chave Pix Titular</Text>
                    <TextInput
                      value={pixKeyInput}
                      onChangeText={setPixKeyInput}
                      placeholder="CPF, E-mail ou Telefone"
                      placeholderTextColor="#7A6E94"
                      style={styles.input}
                    />
                    <TouchableOpacity
                      style={[styles.goldPrimaryBtn, { marginTop: 14 }]}
                      onPress={handleRequestPayout}
                    >
                      <Ionicons name="wallet-outline" size={16} color="#06040A" />
                      <Text style={styles.goldPrimaryBtnText}>Solicitar Repasse Pix</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>
          )}

          {/* ABA 7: PAINEL ADMINISTRATIVO MOBILE (VISÍVEL SOMENTE PARA OWNER/ADMIN/FINANCE/MODERATOR) */}
          {activeTab === 'admin' && isStaffRole(currentUser?.role) && (
            <View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <View>
                  <Text style={styles.traditionMini}>GOVERNANÇA MYSTRA • {currentUser.role}</Text>
                  <Text style={styles.sectionTitle}>Painel Administrativo</Text>
                </View>
                <TouchableOpacity style={styles.outlineGoldBtn} onPress={() => loadAdminDashboard()}>
                  <Text style={styles.outlineGoldBtnText}>{adminLoading ? '...' : 'Atualizar'}</Text>
                </TouchableOpacity>
              </View>

              {adminDashboard ? (
                <>
                  <View style={styles.walletGrid}>
                    <View style={styles.walletBox}>
                      <Text style={styles.walletLabel}>CONTAS REAIS</Text>
                      <Text style={styles.walletGreenValue}>
                        {(adminDashboard.users || []).filter((u: any) => !u.isDemoData).length}
                      </Text>
                    </View>
                    <View style={styles.walletBox}>
                      <Text style={styles.walletLabel}>TOTAL CONTAS</Text>
                      <Text style={styles.walletGoldValue}>{adminDashboard.kpis?.totalUsers || 0}</Text>
                    </View>
                  </View>

                  <View style={[styles.walletGrid, { marginBottom: 14 }]}>
                    <View style={styles.walletBox}>
                      <Text style={styles.walletLabel}>RECEITA MYSTRA</Text>
                      <Text style={styles.walletGoldValue}>
                        R$ {((adminDashboard.kpis?.mystraNetRevenueCents || 0) / 100).toFixed(2)}
                      </Text>
                    </View>
                    <View style={styles.walletBox}>
                      <Text style={styles.walletLabel}>SAQUES PENDENTES</Text>
                      <Text style={styles.walletGreenValue}>
                        R$ {((adminDashboard.kpis?.pendingPayoutsCents || 0) / 100).toFixed(2)}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[styles.goldPrimaryBtn, { marginBottom: 16 }]}
                    onPress={() => Linking.openURL('https://mystra-psi.vercel.app/?section=admin')}
                  >
                    <Ionicons name="open-outline" size={16} color="#06040A" />
                    <Text style={styles.goldPrimaryBtnText}>Abrir Painel Admin Completo na Web</Text>
                  </TouchableOpacity>

                  <Text style={styles.cardTitle}>Usuários Cadastrados ({adminDashboard.users?.length || 0})</Text>
                  <View style={[styles.pickerRow, { marginTop: 8, marginBottom: 10 }]}>
                    <TouchableOpacity
                      style={[
                        styles.pickerBtn,
                        adminUserFilter === 'real' && { backgroundColor: '#D4AF37', borderColor: '#D4AF37' },
                      ]}
                      onPress={() => setAdminUserFilter('real')}
                    >
                      <Text style={[styles.pickerBtnText, adminUserFilter === 'real' && { color: '#06040A' }]}>
                        Contas Reais ({(adminDashboard.users || []).filter((u: any) => !u.isDemoData).length})
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.pickerBtn,
                        adminUserFilter === 'all' && { backgroundColor: '#D4AF37', borderColor: '#D4AF37' },
                      ]}
                      onPress={() => setAdminUserFilter('all')}
                    >
                      <Text style={[styles.pickerBtnText, adminUserFilter === 'all' && { color: '#06040A' }]}>
                        Todas ({adminDashboard.users?.length || 0})
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <TextInput
                    value={adminSearch}
                    onChangeText={(txt) => {
                      setAdminSearch(txt);
                      setAdminUserPage(1);
                    }}
                    placeholder="Buscar usuário por nome, @username ou e-mail..."
                    placeholderTextColor="#7A6E94"
                    style={styles.input}
                  />

                  {(() => {
                    const filteredUsers = [...(adminDashboard.users || [])]
                      .sort((a: any, b: any) => Number(Boolean(a.isDemoData)) - Number(Boolean(b.isDemoData)))
                      .filter((u: any) => {
                        if (adminUserFilter === 'real' && u.isDemoData) return false;
                        const q = adminSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          u.displayName?.toLowerCase().includes(q) ||
                          u.username?.toLowerCase().includes(q) ||
                          u.email?.toLowerCase().includes(q)
                        );
                      });
                    const perPage = 5;
                    const totalPages = Math.max(1, Math.ceil(filteredUsers.length / perPage));
                    const safePage = Math.min(adminUserPage, totalPages);
                    const pagedUsers = filteredUsers.slice((safePage - 1) * perPage, safePage * perPage);
                    return (
                      <>
                        {pagedUsers.map((u: any) => (
                          <View key={u.id} style={styles.card}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                              <Text style={styles.traditionMini}>
                                {u.isDemoData ? '[DEMO]' : 'CONTA REAL'} • {u.role} • {u.status}
                              </Text>
                              <Text style={{ color: '#F5D061', fontSize: 11, fontWeight: '700' }}>
                                {u.wallet?.coinBalance || 0} coins
                              </Text>
                            </View>
                            <Text style={styles.cardTitle}>
                              {u.displayName} {u.isVerified ? '✓' : ''}
                            </Text>
                            <Text style={styles.cardSub}>@{u.username} • {u.email}</Text>
                            <Text style={styles.cardSub}>
                              Tradição: {u.tradition || 'Universal'} • KYC: {u.kycStatus}
                            </Text>
                            {u.role !== 'OWNER' && (
                              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                                <TouchableOpacity
                                  style={styles.outlineGoldBtn}
                                  onPress={() =>
                                    handleAdminManageUser(
                                      u.id,
                                      { isVerified: !u.isVerified, kycStatus: !u.isVerified ? 'APPROVED' : u.kycStatus },
                                      !u.isVerified ? `@${u.username} verificado!` : `Selo removido de @${u.username}.`
                                    )
                                  }
                                >
                                  <Text style={styles.outlineGoldBtnText}>
                                    {u.isVerified ? 'Remover Selo' : 'Verificar / KYC'}
                                  </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={[styles.outlineGoldBtn, { borderColor: u.status === 'ACTIVE' ? '#F43F5E' : '#34D399' }]}
                                  onPress={() =>
                                    handleAdminManageUser(
                                      u.id,
                                      { status: u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' },
                                      u.status === 'ACTIVE' ? `@${u.username} suspenso.` : `@${u.username} reativado.`
                                    )
                                  }
                                >
                                  <Text
                                    style={[
                                      styles.outlineGoldBtnText,
                                      { color: u.status === 'ACTIVE' ? '#FB7185' : '#34D399' },
                                    ]}
                                  >
                                    {u.status === 'ACTIVE' ? 'Suspender' : 'Reativar'}
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            )}
                          </View>
                        ))}
                        <View style={[styles.pickerRow, { alignItems: 'center', marginBottom: 18 }]}>
                          <TouchableOpacity
                            style={[styles.outlineGoldBtn, safePage <= 1 && { opacity: 0.4 }]}
                            disabled={safePage <= 1}
                            onPress={() => setAdminUserPage((p) => Math.max(1, p - 1))}
                          >
                            <Text style={styles.outlineGoldBtnText}>← Anterior</Text>
                          </TouchableOpacity>
                          <Text style={{ color: '#F5D061', fontSize: 12, fontWeight: '700' }}>
                            Página {safePage} / {totalPages}
                          </Text>
                          <TouchableOpacity
                            style={[styles.outlineGoldBtn, safePage >= totalPages && { opacity: 0.4 }]}
                            disabled={safePage >= totalPages}
                            onPress={() => setAdminUserPage((p) => Math.min(totalPages, p + 1))}
                          >
                            <Text style={styles.outlineGoldBtnText}>Próxima →</Text>
                          </TouchableOpacity>
                        </View>
                      </>
                    );
                  })()}

                  {/* TAXA ÚNICA DO MARKETPLACE + CRUD RÁPIDO DE PRESENTES E ITENS */}
                  <View style={styles.card}>
                    <Text style={styles.cardTitle}>Porcentagem do Marketplace (%)</Text>
                    <Text style={styles.cardSub}>Defina sua taxa (%) aplicada em tudo que for vendido na loja:</Text>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                      <TextInput
                        value={adminBulkPercent}
                        onChangeText={setAdminBulkPercent}
                        keyboardType="numeric"
                        style={[styles.input, { flex: 1, marginBottom: 0 }]}
                      />
                      <TouchableOpacity
                        style={[styles.goldPrimaryBtn, { paddingHorizontal: 18 }]}
                        onPress={async () => {
                          try {
                            const bps = Math.round((parseFloat(adminBulkPercent) || 0) * 100);
                            await fetchJsonWithTimeout(
                              `${API_BASE}/admin/commission-rules/marketplace-bulk`,
                              {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                body: JSON.stringify({ percentageBps: bps }),
                              },
                              20000
                            );
                            Alert.alert('MYSTRA', `Taxa do Marketplace atualizada para ${adminBulkPercent}%!`);
                          } catch (err: any) {
                            Alert.alert('Erro', err?.message || 'Falha ao salvar taxa.');
                          }
                        }}
                      >
                        <Text style={styles.goldPrimaryBtnText}>Aplicar</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.card}>
                    <Text style={styles.cardTitle}>Criar Novo Presente Virtual</Text>
                    <TextInput
                      value={adminNewGiftName}
                      onChangeText={setAdminNewGiftName}
                      placeholder="Nome (ex: Coroa Mística)"
                      placeholderTextColor="#7A6E94"
                      style={styles.input}
                    />
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TextInput
                        value={adminNewGiftEmoji}
                        onChangeText={setAdminNewGiftEmoji}
                        placeholder="Emoji"
                        placeholderTextColor="#7A6E94"
                        style={[styles.input, { flex: 1 }]}
                      />
                      <TextInput
                        value={adminNewGiftCoins}
                        onChangeText={setAdminNewGiftCoins}
                        keyboardType="numeric"
                        placeholder="Moedas"
                        placeholderTextColor="#7A6E94"
                        style={[styles.input, { flex: 1 }]}
                      />
                    </View>
                    <TouchableOpacity
                      style={styles.goldPrimaryBtn}
                      onPress={async () => {
                        if (!adminNewGiftName.trim()) return;
                        try {
                          await fetchJsonWithTimeout(
                            `${API_BASE}/admin/gifts`,
                            {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                              body: JSON.stringify({
                                name: adminNewGiftName.trim(),
                                iconEmoji: adminNewGiftEmoji.trim() || '🔮',
                                coinCost: Number(adminNewGiftCoins) || 100,
                              }),
                            },
                            20000
                          );
                          setAdminNewGiftName('');
                          Alert.alert('Criado!', 'Novo presente adicionado à loja.');
                          loadAdminDashboard();
                          loadPublicData();
                        } catch (err: any) {
                          Alert.alert('Erro', err?.message || 'Não foi possível criar.');
                        }
                      }}
                    >
                      <Text style={styles.goldPrimaryBtnText}>+ Adicionar Presente</Text>
                    </TouchableOpacity>
                  </View>

                  {adminCatalog.gifts.map((g: any) => (
                    <View key={g.id} style={styles.card}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={styles.cardTitle}>
                          {g.iconEmoji} {g.name} ({g.coinCost} coins)
                        </Text>
                        <TouchableOpacity
                          onPress={async () => {
                            await fetchJsonWithTimeout(
                              `${API_BASE}/admin/gifts/${g.id}`,
                              { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } },
                              20000
                            );
                            loadAdminDashboard();
                            loadPublicData();
                          }}
                        >
                          <Text style={{ color: '#FB7185', fontWeight: '700', fontSize: 12 }}>Remover</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}

                  {adminCatalog.products.map((prod: any) => (
                    <View key={prod.id} style={styles.card}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1, paddingRight: 10 }}>
                          <Text style={styles.cardTitle}>{prod.title}</Text>
                          <Text style={styles.cardSub}>R$ {(prod.priceCents / 100).toFixed(2)}</Text>
                        </View>
                        <TouchableOpacity
                          onPress={async () => {
                            await fetchJsonWithTimeout(
                              `${API_BASE}/marketplace/products/${prod.id}`,
                              { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } },
                              20000
                            );
                            loadAdminDashboard();
                            loadMarketplaceData();
                          }}
                        >
                          <Text style={{ color: '#FB7185', fontWeight: '700', fontSize: 12 }}>Remover</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </>
              ) : (
                <View style={styles.card}>
                  <ActivityIndicator color="#D4AF37" />
                  <Text style={[styles.cardSub, { textAlign: 'center', marginTop: 10 }]}>
                    Carregando dados administrativos...
                  </Text>
                </View>
              )}
            </View>
          )}
        </ScrollView>
      )}

      {/* MODAL GAVETA DE COMENTÁRIOS ESTILO TIKTOK */}
      <Modal visible={Boolean(commentsPostId)} transparent animationType="slide">
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.modalSheet, { paddingBottom: bottomInset + 16 }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>
                Comentários ({activeCommentsPost?.comments?.length || 0})
              </Text>
              <TouchableOpacity onPress={() => setCommentsPostId(null)}>
                <Ionicons name="close-outline" size={26} color="#C6BCD8" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 300 }}>
              {activeCommentsPost?.comments?.length ? (
                activeCommentsPost.comments.map((c: any) => (
                  <View key={c.id} style={styles.commentItem}>
                    <Text style={styles.commentAuthor}>@{c.author?.username}</Text>
                    <Text style={styles.commentBody}>{c.content}</Text>
                  </View>
                ))
              ) : (
                <Text style={{ color: '#8C7FA6', textAlign: 'center', paddingVertical: 20 }}>
                  Seja o primeiro a comentar!
                </Text>
              )}
            </ScrollView>

            <View style={styles.commentInputRow}>
              <TextInput
                value={commentText}
                onChangeText={setCommentText}
                placeholder="Escreva um comentário..."
                placeholderTextColor="#7A6E94"
                style={[styles.input, { flex: 1, marginBottom: 0 }]}
              />
              <TouchableOpacity style={styles.sendCommentBtn} onPress={handleAddComment}>
                <Ionicons name="send" size={18} color="#06040A" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL DE LOGIN / CADASTRO / CONTINUAR COM GOOGLE */}
      <Modal visible={authModalOpen} transparent animationType="slide">
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.modalSheet, { maxHeight: '90%', paddingBottom: bottomInset + 16 }]}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={{ alignItems: 'center', marginBottom: 14 }}>
                <Image source={MYSTRA_LOGO} style={styles.modalLogo} />
                <Text style={styles.modalTitle}>MYSTRA</Text>
                <Text style={styles.cardSub}>
                  {authMode === 'login' ? 'Entre na sua conta' : 'Crie sua conta gratuita'}
                </Text>
              </View>

              <TouchableOpacity style={styles.googleBtn} onPress={handlePressGoogle} disabled={authSubmitting}>
                <Ionicons name="logo-google" size={18} color="#111" />
                <Text style={styles.googleBtnText}>Continuar com Google</Text>
              </TouchableOpacity>

              <Text style={styles.dividerText}>OU COM E-MAIL E SENHA</Text>

              <TextInput
                value={emailOrUser}
                onChangeText={setEmailOrUser}
                placeholder="E-mail ou @usuário"
                placeholderTextColor="#7A6E94"
                autoCapitalize="none"
                style={styles.input}
              />

              {authMode === 'register' && (
                <>
                  <TextInput
                    value={displayName}
                    onChangeText={setDisplayName}
                    placeholder="Nome de exibição / Nome sacerdotal"
                    placeholderTextColor="#7A6E94"
                    style={styles.input}
                  />
                  <TextInput
                    value={tradition}
                    onChangeText={setTradition}
                    placeholder="Tradição (Umbanda, Bruxaria, Tarot...)"
                    placeholderTextColor="#7A6E94"
                    style={styles.input}
                  />
                </>
              )}

              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Senha"
                placeholderTextColor="#7A6E94"
                secureTextEntry
                style={styles.input}
              />

              <TouchableOpacity
                style={[styles.goldPrimaryBtn, { marginTop: 12 }]}
                onPress={handleEmailAuth}
                disabled={authSubmitting}
              >
                <Text style={styles.goldPrimaryBtnText}>
                  {authSubmitting ? 'Aguarde...' : authMode === 'login' ? 'Entrar' : 'Criar Conta Gratuita'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{ marginTop: 14, alignItems: 'center' }}
                onPress={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
              >
                <Text style={{ color: '#F5D061', fontSize: 13, fontWeight: '600' }}>
                  {authMode === 'login' ? 'Não tem conta? Cadastre-se grátis' : 'Já possui conta? Entrar'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.closeBtn} onPress={() => setAuthModalOpen(false)}>
                <Text style={{ color: '#C6BCD8', textAlign: 'center', fontWeight: '600' }}>Fechar</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL LOJA DE PRESENTES VIRTUAIS (ROSA, TRIDENTE DE EXU, BODE, DRAGÃO...) */}
      <Modal visible={Boolean(selectedGiftTarget)} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeaderRow}>
              <View>
                <Text style={styles.modalTitle}>Presentes Místicos</Text>
                <Text style={styles.cardSub}>Para {selectedGiftTarget?.receiverName}</Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedGiftTarget(null)}>
                <Ionicons name="close-outline" size={26} color="#C6BCD8" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 360 }}>
              {gifts.map((g) => (
                <TouchableOpacity key={g.id} style={styles.giftOption} onPress={() => sendVirtualGift(g)}>
                  <View style={styles.giftMedal}>
                    <Text style={{ fontSize: 22 }}>{g.iconEmoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{g.name}</Text>
                    <Text style={styles.cardSub}>{g.traditionCategory}</Text>
                  </View>
                  <View style={styles.giftPricePill}>
                    <Text style={styles.giftPriceText}>{g.coinCost} coins</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* BARRA DE NAVEGAÇÃO INFERIOR MINIMALISTA DOURADA (ESTILO TIKTOK LUXURY) */}
      <View style={[styles.bottomNav, { paddingBottom: bottomInset }]}>
        <TouchableOpacity style={styles.navBtn} onPress={() => setActiveTab('feed')}>
          <Ionicons
            name={activeTab === 'feed' ? 'flame' : 'flame-outline'}
            size={21}
            color={activeTab === 'feed' ? '#D4AF37' : '#8C7FA6'}
          />
          <Text style={[styles.navLabel, activeTab === 'feed' && styles.navActive]}>Início</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navBtn} onPress={() => setActiveTab('communities')}>
          <Ionicons
            name={activeTab === 'communities' ? 'compass' : 'compass-outline'}
            size={21}
            color={activeTab === 'communities' ? '#D4AF37' : '#8C7FA6'}
          />
          <Text style={[styles.navLabel, activeTab === 'communities' && styles.navActive]}>Grupos</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.centerCreateBtn} onPress={() => setActiveTab('create')}>
          <Ionicons name="add" size={26} color="#06040A" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.navBtn} onPress={() => setActiveTab('live')}>
          <Ionicons
            name={activeTab === 'live' ? 'radio' : 'radio-outline'}
            size={21}
            color={activeTab === 'live' ? '#F43F5E' : '#8C7FA6'}
          />
          <Text style={[styles.navLabel, activeTab === 'live' && { color: '#F43F5E' }]}>LIVE</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navBtn} onPress={() => setActiveTab('market')}>
          <Ionicons
            name={activeTab === 'market' ? 'bag-handle' : 'bag-handle-outline'}
            size={21}
            color={activeTab === 'market' ? '#D4AF37' : '#8C7FA6'}
          />
          <Text style={[styles.navLabel, activeTab === 'market' && styles.navActive]}>Loja</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navBtn} onPress={() => setActiveTab('wallet')}>
          <Ionicons
            name={activeTab === 'wallet' ? 'wallet' : 'wallet-outline'}
            size={21}
            color={activeTab === 'wallet' ? '#D4AF37' : '#8C7FA6'}
          />
          <Text style={[styles.navLabel, activeTab === 'wallet' && styles.navActive]}>Conta</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function MystraMobileApp() {
  return (
    <SafeAreaProvider>
      <MystraMobileContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#06040A' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.22)',
    backgroundColor: '#0C0814',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: { width: 36, height: 36, borderRadius: 10, borderWidth: 1, borderColor: '#D4AF37' },
  logoText: {
    color: '#F5D061',
    fontSize: 18,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    letterSpacing: 4,
  },
  logoSub: { color: '#8C7FA6', fontSize: 9, letterSpacing: 2.2, marginTop: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  muteBtn: {
    padding: 7,
    borderRadius: 16,
    backgroundColor: '#1A1228',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.35)',
  },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#1A1228',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.45)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  coinBadge: { color: '#F5D061', fontWeight: '700', fontSize: 13 },
  goldButtonSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#D4AF37',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  goldButtonText: { color: '#06040A', fontWeight: '700', fontSize: 13 },
  loaderCenter: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  splashLogo: { width: 92, height: 92, borderRadius: 24, borderWidth: 1.5, borderColor: '#D4AF37' },
  splashTitle: {
    color: '#F5D061',
    fontSize: 28,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    letterSpacing: 6,
    marginTop: 14,
  },
  loaderHint: { color: '#8C7FA6', fontSize: 12, marginTop: 10 },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2E1065',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.35)',
  },
  offlineBannerText: { color: '#F5D061', fontSize: 12, fontWeight: '600' },
  tikTokSlide: {
    width: '100%',
    backgroundColor: '#06040A',
    position: 'relative',
    overflow: 'hidden',
  },
  topOverlayBar: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  forYouPill: {
    backgroundColor: 'rgba(6,4,10,0.65)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  forYouText: { color: '#F5D061', fontSize: 12, fontWeight: '700' },
  traditionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 11, 24, 0.86)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.45)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  traditionBadgeText: { color: '#F5D061', fontSize: 11, fontWeight: '600' },
  rightActionRail: {
    position: 'absolute',
    right: 12,
    bottom: 24,
    alignItems: 'center',
    gap: 16,
  },
  avatarFollowWrap: { alignItems: 'center', marginBottom: 4 },
  railAvatar: { width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: '#D4AF37' },
  followBadgePlus: {
    marginTop: -10,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#E11D48',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#06040A',
  },
  railBtn: { alignItems: 'center' },
  railCount: { color: '#FFFFFF', fontSize: 11, fontWeight: '700', marginTop: 2 },
  railGiftCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#D4AF37',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#F5D061',
  },
  bottomCaptionOverlay: {
    position: 'absolute',
    left: 14,
    right: 84,
    bottom: 22,
    backgroundColor: 'rgba(6, 4, 10, 0.72)',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.2)',
  },
  overlayAuthor: { color: '#F5D061', fontWeight: '700', fontSize: 14 },
  overlayCaption: { color: '#F6F1FF', fontSize: 13, marginTop: 4, lineHeight: 18 },
  content: { flex: 1, paddingHorizontal: 14, paddingTop: 14 },
  sectionTitle: {
    color: '#F5D061',
    fontSize: 22,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  sectionSub: { color: '#8C7FA6', fontSize: 12, marginBottom: 14 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  pickerRow: { flexDirection: 'row', gap: 10 },
  pickerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#1A1228',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.35)',
    borderRadius: 14,
    paddingVertical: 12,
  },
  pickerBtnText: { color: '#F6F1FF', fontSize: 12, fontWeight: '700' },
  previewBox: { marginTop: 12, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#D4AF37' },
  previewImg: { width: '100%', height: 220 },
  videoReadyTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 14,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  card: {
    backgroundColor: '#100B18',
    padding: 16,
    borderRadius: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.22)',
  },
  cardTitle: { color: '#F6F1FF', fontSize: 15, fontWeight: '700' },
  cardSub: { color: '#8C7FA6', fontSize: 12.5, marginTop: 3 },
  cardSubInline: { color: '#C6BCD8', fontSize: 12 },
  traditionMini: { color: '#D4AF37', fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 },
  liveHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(225, 29, 72, 0.18)',
    borderWidth: 1,
    borderColor: '#E11D48',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 12,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#F43F5E' },
  livePillText: { color: '#FB7185', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  commIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#1A1228',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  marketFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  goldPrice: { color: '#F5D061', fontSize: 17, fontWeight: '800' },
  outlineGoldBtn: {
    borderWidth: 1,
    borderColor: '#D4AF37',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: 'rgba(212,175,55,0.1)',
  },
  outlineGoldBtnText: { color: '#F5D061', fontWeight: '700', fontSize: 12.5 },
  goldPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#D4AF37',
    paddingVertical: 13,
    borderRadius: 14,
  },
  goldPrimaryBtnText: { color: '#06040A', fontWeight: '800', fontSize: 13.5 },
  inputLabel: { color: '#A79EB8', fontSize: 12, marginTop: 12, marginBottom: 6 },
  input: {
    backgroundColor: '#1A1228',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.28)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: '#F6F1FF',
    fontSize: 14,
    marginBottom: 10,
  },
  walletGrid: { flexDirection: 'row', gap: 10, marginTop: 14 },
  walletBox: {
    flex: 1,
    backgroundColor: '#1A1228',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.2)',
  },
  walletLabel: { color: '#8C7FA6', fontSize: 10, letterSpacing: 1, fontWeight: '700' },
  walletGoldValue: { color: '#F5D061', fontSize: 20, fontWeight: '800', marginTop: 4 },
  walletGreenValue: { color: '#34D399', fontSize: 20, fontWeight: '800', marginTop: 4 },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 8,
    paddingBottom: 10,
    backgroundColor: '#0C0814',
    borderTopWidth: 1,
    borderTopColor: 'rgba(212, 175, 55, 0.22)',
  },
  navBtn: { alignItems: 'center', justifyContent: 'center', minWidth: 48 },
  navLabel: { color: '#8C7FA6', fontSize: 10, marginTop: 3, fontWeight: '600' },
  navActive: { color: '#D4AF37' },
  centerCreateBtn: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: '#D4AF37',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -12,
    borderWidth: 2,
    borderColor: '#06040A',
  },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: '#100B18',
    padding: 20,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.45)',
  },
  modalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  modalLogo: { width: 58, height: 58, borderRadius: 16, borderWidth: 1.5, borderColor: '#D4AF37', marginBottom: 8 },
  modalTitle: {
    color: '#F5D061',
    fontSize: 20,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    letterSpacing: 2,
  },
  commentItem: {
    backgroundColor: '#1A1228',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  commentAuthor: { color: '#F5D061', fontSize: 12, fontWeight: '700' },
  commentBody: { color: '#F6F1FF', fontSize: 13, marginTop: 3 },
  commentInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  sendCommentBtn: {
    backgroundColor: '#D4AF37',
    padding: 12,
    borderRadius: 12,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    paddingVertical: 13,
    borderRadius: 14,
  },
  googleBtnText: { color: '#111111', fontWeight: '700', fontSize: 14 },
  dividerText: {
    color: '#8C7FA6',
    fontSize: 10,
    letterSpacing: 1.8,
    textAlign: 'center',
    marginVertical: 14,
  },
  giftOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    gap: 12,
  },
  giftMedal: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#1A1228',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  giftPricePill: {
    backgroundColor: 'rgba(212,175,55,0.16)',
    borderWidth: 1,
    borderColor: '#D4AF37',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  giftPriceText: { color: '#F5D061', fontWeight: '700', fontSize: 12 },
  closeBtn: { marginTop: 14, padding: 12, backgroundColor: '#1A1228', borderRadius: 12 },
});
