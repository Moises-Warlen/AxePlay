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
} from 'react-native';

/**
 * MYSTRA MOBILE (ANDROID & iOS — REACT NATIVE + EXPO)
 * Conecta-se exatamente ao mesmo Backend e Banco de Dados Unificado (https://mystra-api.onrender.com/api)
 * da versão Web, compartilhando Contas, Carteiras, Presentes Virtuais, Feed, Lives e Marketplace.
 */
const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'https://mystra-api.onrender.com/api';

export default function MystraMobileApp() {
  const [activeTab, setActiveTab] = useState<'feed' | 'communities' | 'create' | 'live' | 'market' | 'wallet'>('feed');
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [lives, setLives] = useState<any[]>([]);
  const [gifts, setGifts] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [communities, setCommunities] = useState<any[]>([]);
  const [selectedGiftPost, setSelectedGiftPost] = useState<any>(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  async function loadInitialData() {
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
    }
  }

  async function quickDemoLogin(email: string) {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: email, password: 'Mystra@2026' }),
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.token);
        setCurrentUser(data.user);
      }
    } catch (e) {
      Alert.alert('Erro de conexão', 'Aguarde alguns segundos e tente novamente (servidor MYSTRA acordando).');
    }
  }

  async function sendVirtualGift(giftCode: string, receiverId: string, postId?: string) {
    if (!token) {
      Alert.alert('Login necessário', 'Entre na sua conta MYSTRA para enviar presentes virtuais.');
      return;
    }
    const res = await fetch(`${API_BASE}/gifts/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ giftCode, receiverId, postId, quantity: 1 }),
    });
    const data = await res.json();
    if (res.ok) {
      if (data.updatedSenderWallet && currentUser) {
        setCurrentUser({ ...currentUser, wallet: data.updatedSenderWallet });
      }
      Alert.alert(
        'Presente Místico Enviado! ✨',
        `Criador recebeu R$ ${(data.commissionCalc.creatorNetAmountCents / 100).toFixed(2)} líquidos e a MYSTRA registrou R$ ${(data.commissionCalc.platformCommissionCents / 100).toFixed(2)} de comissão.`
      );
      setSelectedGiftPost(null);
      loadInitialData();
    } else {
      Alert.alert('Atenção', data.error || 'Não foi possível enviar o presente.');
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <RNStatusBar barStyle="light-content" backgroundColor="#07050A" />

      {/* Top Header MYSTRA */}
      <View style={styles.header}>
        <Text style={styles.logoText}>✨ MYSTRA</Text>
        <View style={styles.headerRight}>
          {currentUser ? (
            <Text style={styles.coinBadge}>🪙 {currentUser.wallet?.coinBalance || 0} Moedas</Text>
          ) : (
            <TouchableOpacity style={styles.goldButtonSmall} onPress={() => quickDemoLogin('usuario@mystra.app')}>
              <Text style={styles.goldButtonText}>Entrar</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Conteúdo Principal */}
      <ScrollView style={styles.content}>
        {activeTab === 'feed' &&
          posts.map((post) => (
            <View key={post.id} style={styles.feedCard}>
              <Image source={{ uri: post.thumbnailUrl }} style={styles.feedImage} />
              <View style={styles.feedOverlay}>
                <Text style={styles.traditionBadge}>{post.traditionTag}</Text>
                <Text style={styles.authorName}>@{post.author?.username}</Text>
                <Text style={styles.captionText}>{post.caption}</Text>
                <View style={styles.actionsRow}>
                  <Text style={styles.actionStat}>❤️ {post.likesCount}</Text>
                  <Text style={styles.actionStat}>💬 {post.commentsCount}</Text>
                  <TouchableOpacity
                    style={styles.giftButton}
                    onPress={() => setSelectedGiftPost(post)}
                  >
                    <Text style={styles.giftButtonText}>🎁 Enviar Presente ({post.giftsTotalCoins} 🪙)</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}

        {activeTab === 'live' &&
          lives.map((live) => (
            <View key={live.id} style={styles.card}>
              <Text style={styles.liveTag}>🔴 AO VIVO • {live.viewerCountCurrent} assistindo</Text>
              <Text style={styles.cardTitle}>{live.title}</Text>
              <Text style={styles.cardSub}>Host: {live.host?.displayName} ({live.tradition})</Text>
            </View>
          ))}

        {activeTab === 'market' &&
          products.map((prod) => (
            <View key={prod.id} style={styles.card}>
              <Text style={styles.cardTitle}>{prod.title}</Text>
              <Text style={styles.goldPrice}>R$ {(prod.priceCents / 100).toFixed(2)}</Text>
              <Text style={styles.cardSub}>{prod.category} • {prod.tradition}</Text>
            </View>
          ))}

        {activeTab === 'communities' &&
          communities.map((comm) => (
            <View key={comm.id} style={styles.card}>
              <Text style={styles.cardTitle}>{comm.iconEmoji} {comm.name}</Text>
              <Text style={styles.cardSub}>{comm.membersCount} membros • {comm.tradition}</Text>
            </View>
          ))}
      </ScrollView>

      {/* Modal Loja de Presentes Virtuais (Rosa, Tridente de Exu, Bode, Dragão...) */}
      <Modal visible={Boolean(selectedGiftPost)} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>🎁 Loja de Presentes MYSTRA</Text>
            <ScrollView style={{ maxHeight: 340 }}>
              {gifts.map((g) => (
                <TouchableOpacity
                  key={g.id}
                  style={styles.giftOption}
                  onPress={() => sendVirtualGift(g.code, selectedGiftPost.authorId, selectedGiftPost.id)}
                >
                  <Text style={styles.giftEmoji}>{g.iconEmoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{g.name}</Text>
                    <Text style={styles.cardSub}>{g.traditionCategory}</Text>
                  </View>
                  <Text style={styles.goldPrice}>{g.coinCost} 🪙</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.closeBtn} onPress={() => setSelectedGiftPost(null)}>
              <Text style={{ color: '#FFF', textAlign: 'center' }}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Barra de Navegação Inferior Nativa */}
      <View style={styles.bottomNav}>
        <TouchableOpacity onPress={() => setActiveTab('feed')}>
          <Text style={[styles.navItem, activeTab === 'feed' && styles.navActive]}>🏠 Início</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setActiveTab('communities')}>
          <Text style={[styles.navItem, activeTab === 'communities' && styles.navActive]}>🏛️ Comunidades</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setActiveTab('live')}>
          <Text style={[styles.navItem, activeTab === 'live' && styles.navActive]}>🔴 LIVE</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setActiveTab('market')}>
          <Text style={[styles.navItem, activeTab === 'market' && styles.navActive]}>🛍️ Loja</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#07050A' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2E1065',
    backgroundColor: '#110D1A',
  },
  logoText: { color: '#D4AF37', fontSize: 20, fontWeight: 'bold', letterSpacing: 2 },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  coinBadge: { color: '#F5D061', fontWeight: 'bold', fontSize: 14 },
  goldButtonSmall: { backgroundColor: '#D4AF37', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20 },
  goldButtonText: { color: '#07050A', fontWeight: 'bold' },
  content: { flex: 1, padding: 12 },
  feedCard: {
    backgroundColor: '#110D1A',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
  },
  feedImage: { width: '100%', height: 320 },
  feedOverlay: { padding: 14 },
  traditionBadge: { color: '#D4AF37', fontSize: 12, fontWeight: 'bold', marginBottom: 4 },
  authorName: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  captionText: { color: '#D1C7E0', fontSize: 14, marginTop: 6 },
  actionsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  actionStat: { color: '#F8F5FF', fontSize: 14 },
  giftButton: { backgroundColor: '#2E1065', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: '#D4AF37' },
  giftButtonText: { color: '#F5D061', fontWeight: 'bold', fontSize: 12 },
  card: { backgroundColor: '#110D1A', padding: 16, borderRadius: 14, marginBottom: 12, borderWidth: 1, borderColor: '#2E1065' },
  cardTitle: { color: '#F8F5FF', fontSize: 16, fontWeight: 'bold' },
  cardSub: { color: '#A79EB8', fontSize: 13, marginTop: 4 },
  liveTag: { color: '#E11D48', fontWeight: 'bold', fontSize: 12, marginBottom: 6 },
  goldPrice: { color: '#D4AF37', fontSize: 16, fontWeight: 'bold', marginTop: 4 },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 14,
    backgroundColor: '#110D1A',
    borderTopWidth: 1,
    borderTopColor: '#2E1065',
  },
  navItem: { color: '#A79EB8', fontSize: 13, fontWeight: '600' },
  navActive: { color: '#D4AF37' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#110D1A', padding: 20, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderColor: '#D4AF37' },
  modalTitle: { color: '#D4AF37', fontSize: 18, fontWeight: 'bold', marginBottom: 12 },
  giftOption: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#1C142B' },
  giftEmoji: { fontSize: 28, marginRight: 12 },
  closeBtn: { marginTop: 14, padding: 12, backgroundColor: '#2E1065', borderRadius: 12 },
});
