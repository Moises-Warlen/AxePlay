import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  SafeAreaView,
  StatusBar as RNStatusBar,
  Alert,
  Modal,
  Platform,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';

WebBrowser.maybeCompleteAuthSession();

/**
 * MYSTRA MOBILE v1.1 (ANDROID & iOS — REACT NATIVE + EXPO SDK 58)
 * Visual Místico Luxury (Preto Abissal #06040A, Roxo Profundo #2E1065, Dourado Imperial #D4AF37)
 * Conectado à API Unificada MYSTRA (https://mystra-api.onrender.com/api)
 */
function normalizeApiUrl(raw?: string): string {
  const base = (raw || 'https://mystra-api.onrender.com/api').trim().replace(/\/+$/, '');
  return base.endsWith('/api') ? base : `${base}/api`;
}
const API_BASE = normalizeApiUrl(process.env.EXPO_PUBLIC_API_URL);
const GOOGLE_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ||
  '890925026078-jg6e84djaj6stjr3t1q95bttaqr74d7q.apps.googleusercontent.com';

const DISPLAY_FONT = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia',
});

const MYSTRA_LOGO = require('./assets/icon.png');

type TabKey = 'feed' | 'communities' | 'create' | 'live' | 'market' | 'wallet';

export default function MystraMobileApp() {
  const [activeTab, setActiveTab] = useState<TabKey>('feed');
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Dados da plataforma
  const [posts, setPosts] = useState<any[]>([]);
  const [lives, setLives] = useState<any[]>([]);
  const [gifts, setGifts] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [communities, setCommunities] = useState<any[]>([]);
  const [walletData, setWalletData] = useState<any>(null);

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

  const [pubCaption, setPubCaption] = useState<string>('');
  const [pubTradition, setPubTradition] = useState<string>('Umbanda & Candomblé');
  const [pixKeyInput, setPixKeyInput] = useState<string>('');
  const [payoutReais, setPayoutReais] = useState<string>('50');

  // Google OAuth nativo via Expo AuthSession
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'mystra' });
  const [googleRequest, googleResponse, promptGoogleAsync] = AuthSession.useAuthRequest(
    {
      clientId: GOOGLE_CLIENT_ID || 'configure_google_client_id',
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

  async function loadPublicData() {
    try {
      const [feedRes, livesRes, giftsRes, marketRes, commRes] = await Promise.all([
        fetch(`${API_BASE}/feed`).then((r) => r.json()),
        fetch(`${API_BASE}/lives`).then((r) => r.json()),
        fetch(`${API_BASE}/gifts`).then((r) => r.json()),
        fetch(`${API_BASE}/marketplace/products`).then((r) => r.json()),
        fetch(`${API_BASE}/communities`).then((r) => r.json()),
      ]);
      setPosts(feedRes.posts || []);
      setLives(livesRes.lives || []);
      setGifts(giftsRes.gifts || []);
      setProducts(marketRes.products || []);
      setCommunities(commRes.communities || []);
    } catch (err) {
      console.warn('Aguardando conexão com API MYSTRA:', err);
    } finally {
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
      Alert.alert(
        'Bem-vindo(a) à MYSTRA',
        data.isNewUser
          ? `Conta Google criada! Você ganhou +100 Mystra Coins.`
          : `Olá novamente, ${data.user.displayName}!`
      );
    } catch {
      Alert.alert('Erro de conexão', 'Aguarde alguns segundos e tente novamente.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handlePressGoogle() {
    if (!GOOGLE_CLIENT_ID) {
      Alert.alert(
        'Login com Google',
        'Adicione seu EXPO_PUBLIC_GOOGLE_CLIENT_ID no arquivo apps/mobile/eas.json para ativar o login Google nativo neste APK.'
      );
      return;
    }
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
      Alert.alert(
        authMode === 'login' ? 'Sessão Iniciada' : 'Conta Criada',
        `Bem-vindo(a) à MYSTRA, ${data.user.displayName}!`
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
    Alert.alert('Sessão encerrada', 'Você saiu da sua conta MYSTRA.');
  }

  async function handleLikePost(postId: string) {
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    const res = await fetch(`${API_BASE}/posts/${postId}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) loadPublicData();
  }

  async function sendVirtualGift(gift: any) {
    if (!token || !selectedGiftTarget) {
      setAuthModalOpen(true);
      return;
    }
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
  }

  async function handlePublish() {
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    if (!pubCaption.trim()) {
      Alert.alert('Legenda obrigatória', 'Escreva a mensagem ou ensinamento da sua publicação.');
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
        traditionTag: pubTradition,
        visibility: 'PUBLIC',
      }),
    });
    if (res.ok) {
      setPubCaption('');
      Alert.alert('Publicado', 'Seu conteúdo já está no feed da MYSTRA!');
      setActiveTab('feed');
      loadPublicData();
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

  return (
    <SafeAreaView style={styles.container}>
      <RNStatusBar barStyle="light-content" />

      {/* CABEÇALHO MÍSTICO LUXURY MYSTRA */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Image source={MYSTRA_LOGO} style={styles.brandIcon} />
          <View>
            <Text style={styles.logoText}>MYSTRA</Text>
            <Text style={styles.logoSub}>SANTUÁRIO SOCIAL</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          {currentUser ? (
            <TouchableOpacity style={styles.coinPill} onPress={() => setActiveTab('wallet')}>
              <Ionicons name="sparkles-outline" size={14} color="#F5D061" />
              <Text style={styles.coinBadge}>{walletData?.coinBalance ?? currentUser.wallet?.coinBalance ?? 0}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.goldButtonSmall} onPress={() => setAuthModalOpen(true)}>
              <Ionicons name="person-outline" size={14} color="#06040A" />
              <Text style={styles.goldButtonText}>Entrar</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* CONTEÚDO PRINCIPAL */}
      {loading ? (
        <View style={styles.loaderCenter}>
          <Image source={MYSTRA_LOGO} style={styles.splashLogo} />
          <Text style={styles.splashTitle}>MYSTRA</Text>
          <ActivityIndicator color="#D4AF37" size="large" style={{ marginTop: 18 }} />
          <Text style={styles.loaderHint}>Conectando ao servidor místico...</Text>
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
          {/* ABA 1: FEED DE VÍDEOS */}
          {activeTab === 'feed' && (
            <View>
              <Text style={styles.sectionTitle}>Para Você</Text>
              {posts.map((post) => (
                <View key={post.id} style={styles.feedCard}>
                  <View style={styles.mediaWrapper}>
                    <Image source={{ uri: post.thumbnailUrl }} style={styles.feedImage} />
                    <View style={styles.traditionPill}>
                      <Ionicons name="moon-outline" size={11} color="#F5D061" />
                      <Text style={styles.traditionBadgeText}>{post.traditionTag}</Text>
                    </View>
                  </View>

                  <View style={styles.feedBody}>
                    <View style={styles.authorRow}>
                      <Image
                        source={{
                          uri:
                            post.author?.avatarUrl ||
                            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100',
                        }}
                        style={styles.avatarSmall}
                      />
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Text style={styles.authorName}>@{post.author?.username}</Text>
                          {post.author?.isVerified && (
                            <Ionicons name="checkmark-circle" size={14} color="#D4AF37" />
                          )}
                        </View>
                        <Text style={styles.locationText}>{post.locationName || 'Brasil'}</Text>
                      </View>
                    </View>

                    <Text style={styles.captionText}>{post.caption}</Text>

                    <View style={styles.actionsRow}>
                      <TouchableOpacity style={styles.iconStatBtn} onPress={() => handleLikePost(post.id)}>
                        <Ionicons name="heart-outline" size={19} color="#F43F5E" />
                        <Text style={styles.actionStat}>{post.likesCount}</Text>
                      </TouchableOpacity>

                      <View style={styles.iconStatBtn}>
                        <Ionicons name="chatbubble-outline" size={18} color="#C6BCD8" />
                        <Text style={styles.actionStat}>{post.commentsCount}</Text>
                      </View>

                      <TouchableOpacity
                        style={styles.giftButton}
                        onPress={() =>
                          setSelectedGiftTarget({
                            receiverId: post.author.id,
                            receiverName: post.author.displayName,
                            postId: post.id,
                          })
                        }
                      >
                        <Ionicons name="gift-outline" size={15} color="#F5D061" />
                        <Text style={styles.giftButtonText}>Presentear ({post.giftsTotalCoins})</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}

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

          {/* ABA 4: PUBLICAR CONTEÚDO */}
          {activeTab === 'create' && (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Nova Publicação</Text>
              <Text style={styles.sectionSub}>Compartilhe ensinamentos, rituais ou reflexões</Text>

              <Text style={styles.inputLabel}>Legenda e #Hashtags</Text>
              <TextInput
                value={pubCaption}
                onChangeText={setPubCaption}
                placeholder="Escreva sua mensagem espiritual..."
                placeholderTextColor="#7A6E94"
                multiline
                numberOfLines={4}
                style={[styles.input, { height: 110, textAlignVertical: 'top' }]}
              />

              <Text style={styles.inputLabel}>Tradição / Vertente</Text>
              <TextInput
                value={pubTradition}
                onChangeText={setPubTradition}
                placeholder="Umbanda, Quimbanda, Bruxaria, Tarot..."
                placeholderTextColor="#7A6E94"
                style={styles.input}
              />

              <TouchableOpacity style={[styles.goldPrimaryBtn, { marginTop: 16 }]} onPress={handlePublish}>
                <Ionicons name="send-outline" size={16} color="#06040A" />
                <Text style={styles.goldPrimaryBtnText}>Publicar no Feed MYSTRA</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ABA 5: MARKETPLACE */}
          {activeTab === 'market' && (
            <View>
              <Text style={styles.sectionTitle}>Marketplace & Oráculos</Text>
              <Text style={styles.sectionSub}>Livros, baralhos, búzios, cursos e artesanato</Text>
              {products.map((prod) => (
                <View key={prod.id} style={styles.card}>
                  <Text style={styles.traditionMini}>{prod.category}</Text>
                  <Text style={styles.cardTitle}>{prod.title}</Text>
                  <Text style={styles.cardSub}>{prod.tradition}</Text>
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
        </ScrollView>
      )}

      {/* MODAL DE LOGIN / CADASTRO / CONTINUAR COM GOOGLE */}
      <Modal visible={authModalOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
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
          </View>
        </View>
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
      <View style={styles.bottomNav}>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#06040A' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.22)',
    backgroundColor: '#0C0814',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: { width: 38, height: 38, borderRadius: 11, borderWidth: 1, borderColor: '#D4AF37' },
  logoText: {
    color: '#F5D061',
    fontSize: 19,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    letterSpacing: 4,
  },
  logoSub: { color: '#8C7FA6', fontSize: 9, letterSpacing: 2.2, marginTop: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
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
  feedCard: {
    backgroundColor: '#100B18',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.24)',
  },
  mediaWrapper: { position: 'relative' },
  feedImage: { width: '100%', height: 340 },
  traditionPill: {
    position: 'absolute',
    top: 12,
    right: 12,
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
  feedBody: { padding: 14 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  avatarSmall: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: '#D4AF37' },
  authorName: { color: '#F6F1FF', fontSize: 14, fontWeight: '700' },
  locationText: { color: '#8C7FA6', fontSize: 11 },
  captionText: { color: '#D7CEE8', fontSize: 13.5, lineHeight: 20 },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  iconStatBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionStat: { color: '#F6F1FF', fontSize: 13, fontWeight: '600' },
  giftButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#231144',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.65)',
  },
  giftButtonText: { color: '#F5D061', fontWeight: '700', fontSize: 12 },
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
