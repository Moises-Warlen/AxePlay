'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Flame,
  Play,
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  Gift,
  Search,
  Users,
  Radio,
  Calendar,
  ShoppingBag,
  Wallet,
  ShieldCheck,
  Bell,
  Send,
  PlusCircle,
  LogOut,
  CheckCircle2,
  MapPin,
  Crown,
  Settings,
  AlertTriangle,
  FileText,
  DollarSign,
  TrendingUp,
  Lock,
  Eye,
  Sliders,
  RefreshCw,
  Award,
  Smartphone,
  Coins,
  ChevronUp,
  ChevronDown,
  Landmark,
  BarChart3,
  ShieldAlert,
  CreditCard,
  Compass,
  Moon,
  Upload,
  Video,
  Image as ImageIcon,
  Volume2,
  VolumeX,
  UserPlus,
  UserCheck,
  X,
  Flag,
  Package,
  VideoOff,
  Camera,
  Square,
  Trash2,
  Pencil,
} from 'lucide-react';

function normalizeApiUrl(raw?: string): string {
  const fallback =
    typeof window !== 'undefined' && window.location.hostname === 'localhost'
      ? 'http://localhost:4000/api'
      : 'https://mystra-api.onrender.com/api';
  const base = (raw || fallback).trim().replace(/\/+$/, '');
  return base.endsWith('/api') ? base : `${base}/api`;
}

async function safeJson(res: Response): Promise<any> {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { error: `Servidor respondeu com status ${res.status}. Tente novamente em instantes.` };
  }
}

async function prepareMediaPayload(file: File): Promise<{ dataBase64: string; mimeType: string; fileName: string }> {
  if (file.type.startsWith('image/')) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new window.Image();
        img.onload = () => {
          const maxDim = 1280;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve({ dataBase64: String(reader.result), mimeType: file.type, fileName: file.name });
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.84);
          resolve({ dataBase64: compressed, mimeType: 'image/jpeg', fileName: file.name });
        };
        img.onerror = () => resolve({ dataBase64: String(reader.result), mimeType: file.type, fileName: file.name });
        img.src = String(reader.result);
      };
      reader.onerror = () => reject(new Error('Falha ao ler a foto selecionada.'));
      reader.readAsDataURL(file);
    });
  }

  // Vídeo (MP4 / WEBM / MOV)
  if (file.size > 16 * 1024 * 1024) {
    throw new Error('O vídeo selecionado passa de 16 MB. Envie um vídeo curto (até 16 MB) estilo TikTok.');
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        dataBase64: String(reader.result),
        mimeType: file.type || 'video/mp4',
        fileName: file.name,
      });
    reader.onerror = () => reject(new Error('Falha ao ler o vídeo selecionado.'));
    reader.readAsDataURL(file);
  });
}

const API_URL = normalizeApiUrl(process.env.NEXT_PUBLIC_API_URL);
const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  '890925026078-jg6e84djaj6stjr3t1q95bttaqr74d7q.apps.googleusercontent.com';

declare global {
  interface Window {
    google?: any;
  }
}

function GoogleLogoSvg({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

type MainSection =
  | 'splash'
  | 'auth'
  | 'feed'
  | 'lives'
  | 'communities'
  | 'temples'
  | 'events'
  | 'marketplace'
  | 'publish'
  | 'messages'
  | 'notifications'
  | 'profile'
  | 'wallet'
  | 'admin'
  | 'legal';

export default function MystraPlatformPage() {
  const [section, setSection] = useState<MainSection>('feed');
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [toast, setToast] = useState<{ title: string; subtitle?: string; type?: 'gold' | 'error' } | null>(null);
  const [giftBurst, setGiftBurst] = useState<{ emoji: string; name: string; sender: string } | null>(null);

  // Filtros e dados da API
  const [selectedTradition, setSelectedTradition] = useState<string>('Todas');
  const [feedTab, setFeedTab] = useState<'for_you' | 'following'>('for_you');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [apiStatus, setApiStatus] = useState<'connecting' | 'online' | 'error'>('connecting');
  const [posts, setPosts] = useState<any[]>([]);
  const [activePostIndex, setActivePostIndex] = useState<number>(0);
  const [failedVideoIds, setFailedVideoIds] = useState<Record<string, boolean>>({});
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [likedPostIds, setLikedPostIds] = useState<Record<string, boolean>>({});
  const [savedPostIds, setSavedPostIds] = useState<Record<string, boolean>>({});
  const [followedAuthorIds, setFollowedAuthorIds] = useState<Record<string, boolean>>({});
  const [unlockedPostIds, setUnlockedPostIds] = useState<Record<string, boolean>>({});
  const [commentsModalPostId, setCommentsModalPostId] = useState<string | null>(null);
  const [publicProfile, setPublicProfile] = useState<any>(null);
  const [reportTarget, setReportTarget] = useState<{ targetType: string; targetId: string; reportedUserId?: string; label: string } | null>(null);
  const [reportCategory, setReportCategory] = useState<string>('SCAM_FRAUD');
  const [reportDescription, setReportDescription] = useState<string>('');
  const [touchStartY, setTouchStartY] = useState<number | null>(null);
  const [heartBurst, setHeartBurst] = useState<boolean>(false);
  const [lives, setLives] = useState<any[]>([]);
  const [selectedLive, setSelectedLive] = useState<any>(null);
  const [liveChatInput, setLiveChatInput] = useState<string>('');
  const [startLiveModalOpen, setStartLiveModalOpen] = useState<boolean>(false);
  const [newLiveTitle, setNewLiveTitle] = useState<string>('');
  const [newLiveTradition, setNewLiveTradition] = useState<string>('Universal');
  const [localCameraStream, setLocalCameraStream] = useState<MediaStream | null>(null);
  const [giftsCatalog, setGiftsCatalog] = useState<any[]>([]);
  const [giftModalTarget, setGiftModalTarget] = useState<{
    receiverId: string;
    receiverName: string;
    liveStreamId?: string;
    postId?: string;
  } | null>(null);

  const [communities, setCommunities] = useState<any[]>([]);
  const [spiritualCenters, setSpiritualCenters] = useState<any[]>([]);
  const [selectedCenter, setSelectedCenter] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [subscriptionPlans, setSubscriptionPlans] = useState<any[]>([]);
  const [myOrders, setMyOrders] = useState<any[]>([]);
  const [myBookings, setMyBookings] = useState<any[]>([]);
  const [marketSubTab, setMarketSubTab] = useState<'products' | 'consultations' | 'my_orders'>('products');
  const [sellModalOpen, setSellModalOpen] = useState<boolean>(false);
  const [sellKind, setSellKind] = useState<'PRODUCT' | 'SERVICE'>('PRODUCT');
  const [sellTitle, setSellTitle] = useState<string>('');
  const [sellCategory, setSellCategory] = useState<string>('Livros & Grimórios');
  const [sellDescription, setSellDescription] = useState<string>('');
  const [sellPriceReais, setSellPriceReais] = useState<string>('79.90');
  const [sellIsDigital, setSellIsDigital] = useState<boolean>(false);
  const [editProfileName, setEditProfileName] = useState<string>('');
  const [editProfileBio, setEditProfileBio] = useState<string>('');
  const [editProfileTradition, setEditProfileTradition] = useState<string>('');
  const [editProfilePix, setEditProfilePix] = useState<string>('');
  const [editProfileDoc, setEditProfileDoc] = useState<string>('');
  const [newPlanName, setNewPlanName] = useState<string>('');
  const [newPlanPriceReais, setNewPlanPriceReais] = useState<string>('19.90');
  const [newPlanDesc, setNewPlanDesc] = useState<string>('');
  const [modDecisionNotes, setModDecisionNotes] = useState<Record<string, string>>({});

  const [walletData, setWalletData] = useState<any>(null);
  const [walletTransactions, setWalletTransactions] = useState<any[]>([]);
  const [payoutAmountReais, setPayoutAmountReais] = useState<string>('100');
  const [payoutPixKey, setPayoutPixKey] = useState<string>('');

  const [messages, setMessages] = useState<any[]>([]);
  const [directoryUsers, setDirectoryUsers] = useState<any[]>([]);
  const [selectedMessageUserId, setSelectedMessageUserId] = useState<string>('');
  const [newMessageText, setNewMessageText] = useState<string>('');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [commentInput, setCommentInput] = useState<string>('');

  // Formulário de Publicação (Vídeo e Foto Real estilo TikTok + Câmera ao Vivo)
  const [pubMediaType, setPubMediaType] = useState<'VIDEO' | 'IMAGE'>('VIDEO');
  const [pubFile, setPubFile] = useState<File | null>(null);
  const [pubPreviewUrl, setPubPreviewUrl] = useState<string | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState<boolean>(false);
  const [cameraOpen, setCameraOpen] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [pubCaption, setPubCaption] = useState<string>('');
  const [pubTradition, setPubTradition] = useState<string>('Umbanda & Candomblé');
  const [pubVisibility, setPubVisibility] = useState<string>('PUBLIC');
  const [pubPriceReais, setPubPriceReais] = useState<string>('0');
  const [pubLocation, setPubLocation] = useState<string>('São Paulo - SP');

  // Formulário de Auth
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'recover'>('login');
  const [authIdentifier, setAuthIdentifier] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [authUsername, setAuthUsername] = useState<string>('');
  const [authDisplayName, setAuthDisplayName] = useState<string>('');
  const [authTradition, setAuthTradition] = useState<string>('Universalista & Ocultismo');
  const [authIsCreator, setAuthIsCreator] = useState<boolean>(true);
  const [googleLoading, setGoogleLoading] = useState<boolean>(false);

  // Painel Administrativo Master
  const [adminData, setAdminData] = useState<any>(null);
  const [adminTab, setAdminTab] = useState<'overview' | 'users' | 'catalog' | 'commissions' | 'payouts' | 'moderation' | 'audit'>('overview');
  const [adminUserSearch, setAdminUserSearch] = useState<string>('');
  const [adminUserOriginFilter, setAdminUserOriginFilter] = useState<'all' | 'real' | 'demo'>('all');
  const [adminUsersPage, setAdminUsersPage] = useState<number>(1);
  const [adminUsersPerPage, setAdminUsersPerPage] = useState<number>(6);
  const [adminPagedData, setAdminPagedData] = useState<any>(null);
  const [adminGiftsList, setAdminGiftsList] = useState<any[]>([]);
  const [adminCatalog, setAdminCatalog] = useState<{ products: any[]; services: any[] }>({ products: [], services: [] });
  const [editingGiftId, setEditingGiftId] = useState<string | null>(null);
  const [giftNameInput, setGiftNameInput] = useState<string>('');
  const [giftEmojiInput, setGiftEmojiInput] = useState<string>('🔮');
  const [giftCoinsInput, setGiftCoinsInput] = useState<string>('100');
  const [giftCategoryInput, setGiftCategoryInput] = useState<string>('Universal');
  const [editingCatalogProdId, setEditingCatalogProdId] = useState<string | null>(null);
  const [catProdTitle, setCatProdTitle] = useState<string>('');
  const [catProdPriceReais, setCatProdPriceReais] = useState<string>('49.90');
  const [catProdStock, setCatProdStock] = useState<string>('15');
  const [bulkMarketplacePercent, setBulkMarketplacePercent] = useState<string>('15');
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [editingPercent, setEditingPercent] = useState<string>('25');
  const [editingFixedReais, setEditingFixedReais] = useState<string>('0');

  const traditionsList = [
    'Todas',
    'Umbanda',
    'Quimbanda',
    'Candomblé',
    'Luciferianismo',
    'Bruxaria & Wicca',
    'Ocultismo',
    'Cartomancia & Oráculos',
  ];

  function notify(title: string, subtitle?: string, type: 'gold' | 'error' = 'gold') {
    setToast({ title, subtitle, type });
    setTimeout(() => setToast(null), 4800);
  }

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const sec = params.get('section') as MainSection | null;
      if (sec) setSection(sec);
    }
    bootstrapSessionAndData();
  }, []);

  async function bootstrapSessionAndData() {
    try {
      const savedToken = typeof window !== 'undefined' ? window.localStorage.getItem('mystra_token') : null;
      if (savedToken) {
        setToken(savedToken);
        await refreshAllData(savedToken);
      } else {
        await refreshPublicData();
      }
    } catch (e) {
      console.error('Erro ao conectar na API:', e);
      await refreshPublicData();
    }
  }

  async function refreshPublicData(
    traditionFilter = selectedTradition,
    query = searchQuery,
    tabMode = feedTab,
    userObj = currentUser
  ) {
    try {
      const feedParams = new URLSearchParams();
      if (traditionFilter && traditionFilter !== 'Todas') feedParams.set('tradition', traditionFilter);
      if (query) feedParams.set('search', query);
      if (tabMode === 'following' && userObj?.id) {
        feedParams.set('tab', 'following');
        feedParams.set('followerId', userObj.id);
      }

      const [feedR, livesR, giftsR, commR, centersR, eventsR, plansR] = await Promise.all([
        fetch(`${API_URL}/feed?${feedParams.toString()}`).then(safeJson),
        fetch(`${API_URL}/lives`).then(safeJson),
        fetch(`${API_URL}/gifts`).then(safeJson),
        fetch(`${API_URL}/communities`).then(safeJson),
        fetch(`${API_URL}/spiritual-centers`).then(safeJson),
        fetch(`${API_URL}/events`).then(safeJson),
        fetch(`${API_URL}/subscriptions/plans`).then(safeJson),
      ]);

      if (feedR.error && !feedR.posts) {
        setApiStatus('error');
        return;
      }
      setApiStatus('online');
      setPosts(feedR.posts || []);
      const liveList = livesR.lives || [];
      setLives(liveList);
      if (!selectedLive && liveList.length > 0) {
        setSelectedLive(liveList[0]);
      } else if (selectedLive) {
        const updatedLive = liveList.find((l: any) => l.id === selectedLive.id);
        if (updatedLive) setSelectedLive(updatedLive);
      }
      setGiftsCatalog(giftsR.gifts || []);
      setCommunities(commR.communities || []);
      const cList = centersR.centers || [];
      setSpiritualCenters(cList);
      if (!selectedCenter && cList.length > 0) setSelectedCenter(cList[0]);
      setEvents(eventsR.events || []);
      setSubscriptionPlans(plansR.plans || []);
    } catch (e) {
      console.error(e);
    }
  }

  async function fetchAdminUsersPage(
    page = adminUsersPage,
    origin = adminUserOriginFilter,
    search = adminUserSearch,
    limit = adminUsersPerPage,
    activeToken = token
  ) {
    if (!activeToken) return;
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      origin,
      search,
    });
    const res = await fetch(`${API_URL}/admin/users?${params.toString()}`, {
      headers: { Authorization: `Bearer ${activeToken}` },
    });
    if (res.ok) {
      const data = await safeJson(res);
      setAdminPagedData(data);
    }
  }

  async function refreshAllData(activeToken = token) {
    await refreshPublicData();
    if (!activeToken) return;

    try {
      const headers = { Authorization: `Bearer ${activeToken}` };
      const [meR, walletR, msgR, dirR, notifR, ordersR, prodR, servR] = await Promise.all([
        fetch(`${API_URL}/auth/me`, { headers }).then(safeJson),
        fetch(`${API_URL}/wallet/me`, { headers }).then(safeJson),
        fetch(`${API_URL}/messages`, { headers }).then(safeJson),
        fetch(`${API_URL}/users/directory`, { headers }).then(safeJson),
        fetch(`${API_URL}/notifications`, { headers }).then(safeJson),
        fetch(`${API_URL}/marketplace/my-orders`, { headers }).then(safeJson),
        fetch(`${API_URL}/marketplace/products`, { headers }).then(safeJson),
        fetch(`${API_URL}/services`, { headers }).then(safeJson),
      ]);

      if (meR.user) {
        setCurrentUser(meR.user);
        setEditProfileName(meR.user.displayName || '');
        setEditProfileBio(meR.user.bio || '');
        setEditProfileTradition(meR.user.tradition || '');
        setEditProfilePix(meR.user.pixKey || '');
      }
      if (walletR.wallet) {
        setWalletData(walletR.wallet);
        setWalletTransactions(walletR.transactions || []);
      }
      setMessages(msgR.messages || []);
      const dirList = dirR.users || [];
      setDirectoryUsers(dirList);
      setSelectedMessageUserId((prev) =>
        prev && dirList.some((u: any) => u.id === prev) ? prev : dirList[0]?.id || ''
      );
      setNotifications(notifR.notifications || []);
      setMyOrders(ordersR.orders || []);
      setMyBookings(ordersR.bookings || []);
      setProducts(prodR.products || []);
      setServices(servR.services || []);

      if (meR.user && ['OWNER', 'ADMIN', 'FINANCE', 'MODERATOR'].includes(meR.user.role)) {
        const [admR, admGiftsR, admCatR] = await Promise.all([
          fetch(`${API_URL}/admin/dashboard`, { headers }),
          fetch(`${API_URL}/admin/gifts`, { headers }),
          fetch(`${API_URL}/admin/catalog`, { headers }),
        ]);
        if (admR.ok) {
          const admJson = await safeJson(admR);
          setAdminData(admJson);
        }
        if (admGiftsR.ok) {
          const gJson = await safeJson(admGiftsR);
          setAdminGiftsList(gJson.gifts || []);
        }
        if (admCatR.ok) {
          const cJson = await safeJson(admCatR);
          setAdminCatalog({ products: cJson.products || [], services: cJson.services || [] });
        }
        await fetchAdminUsersPage(adminUsersPage, adminUserOriginFilter, adminUserSearch, adminUsersPerPage, activeToken);
      } else {
        setAdminData(null);
        setAdminPagedData(null);
        setAdminGiftsList([]);
        setAdminCatalog({ products: [], services: [] });
      }
    } catch (e) {
      console.error(e);
    }
  }

  function persistSession(newToken: string, userObj: any) {
    setToken(newToken);
    setCurrentUser(userObj);
    if (userObj?.pixKey) setPayoutPixKey(userObj.pixKey);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('mystra_token', newToken);
    }
  }

  function handleLogout() {
    setToken(null);
    setCurrentUser(null);
    setWalletData(null);
    setWalletTransactions([]);
    setAdminData(null);
    setAdminPagedData(null);
    setAdminGiftsList([]);
    setAdminCatalog({ products: [], services: [] });
    setProducts([]);
    setServices([]);
    setMessages([]);
    setDirectoryUsers([]);
    setSelectedMessageUserId('');
    setNotifications([]);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('mystra_token');
    }
    setSection('feed');
    notify('Sessão encerrada', 'Você saiu da sua conta MYSTRA com segurança.');
  }

  function handleGoogleLogin() {
    if (!GOOGLE_CLIENT_ID) {
      notify(
        'Login com Google quase pronto!',
        'Configure a variável NEXT_PUBLIC_GOOGLE_CLIENT_ID na Vercel com o seu Client ID gratuito do Google Cloud Console.',
        'error'
      );
      return;
    }
    if (typeof window === 'undefined' || !window.google?.accounts?.oauth2) {
      notify('Carregando serviço do Google...', 'Aguarde 2 segundos e clique novamente.', 'error');
      return;
    }

    setGoogleLoading(true);
    try {
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: 'openid email profile',
        callback: async (tokenResponse: any) => {
          try {
            if (!tokenResponse?.access_token) {
              setGoogleLoading(false);
              return;
            }
            const res = await fetch(`${API_URL}/auth/google`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ accessToken: tokenResponse.access_token }),
            });
            const data = await safeJson(res);
            if (!res.ok) {
              notify('Erro ao entrar com Google', data.error || 'Falha na autenticação.', 'error');
              setGoogleLoading(false);
              return;
            }
            persistSession(data.token, data.user);
            await refreshAllData(data.token);
            setSection('feed');
            notify(
              data.isNewUser
                ? `Bem-vindo(a) à MYSTRA, ${data.user.displayName}!`
                : `Bem-vindo(a) de volta, ${data.user.displayName}!`,
              data.isNewUser
                ? 'Conta criada com Google + 100 Mystra Coins de boas-vindas.'
                : 'Sessão Google autenticada com sucesso.'
            );
          } catch (err: any) {
            notify('Erro na autenticação Google', err.message, 'error');
          } finally {
            setGoogleLoading(false);
          }
        },
        error_callback: (err: any) => {
          setGoogleLoading(false);
          if (err?.type === 'popup_failed_to_open') {
            notify(
              'Pop-up bloqueado pelo navegador',
              'Permita pop-ups para abrir a janela do Google ou entre com E-mail e Senha.',
              'error'
            );
          }
        },
      });
      client.requestAccessToken();
    } catch (err: any) {
      setGoogleLoading(false);
      notify('Erro ao abrir login Google', err.message, 'error');
    }
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (authMode === 'login') {
        const res = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: authIdentifier, password: authPassword }),
        });
        const data = await safeJson(res);
        if (!res.ok) {
          notify('Falha na autenticação', data.error || 'Verifique suas credenciais.', 'error');
          return;
        }
        persistSession(data.token, data.user);
        await refreshAllData(data.token);
        const isStaff = ['OWNER', 'ADMIN', 'FINANCE', 'MODERATOR'].includes(data.user?.role);
        setSection(isStaff ? 'admin' : 'feed');
        notify(
          isStaff
            ? `Painel Admin Liberado — ${data.user.displayName}`
            : `Bem-vindo(a) à MYSTRA, ${data.user.displayName}!`,
          isStaff ? `Acesso administrativo (${data.user.role}) ativo.` : 'Conexão espiritual e financeira ativa.'
        );
      } else if (authMode === 'register') {
        const res = await fetch(`${API_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: authIdentifier,
            username: authUsername || authIdentifier.split('@')[0],
            password: authPassword,
            displayName: authDisplayName || 'Novo Iniciado MYSTRA',
            tradition: authTradition,
            isCreator: authIsCreator,
          }),
        });
        const data = await safeJson(res);
        if (!res.ok) {
          notify('Erro no cadastro', data.error || 'Não foi possível criar sua conta.', 'error');
          return;
        }
        persistSession(data.token, data.user);
        await refreshAllData(data.token);
        setSection('feed');
        notify('Conta criada com sucesso!', 'Você ganhou +100 Mystra Coins de boas-vindas!');
      } else {
        const res = await fetch(`${API_URL}/auth/recover-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: authIdentifier, newPassword: authPassword }),
        });
        const data = await safeJson(res);
        if (!res.ok) {
          notify('Erro na recuperação', data.error, 'error');
          return;
        }
        notify('Recuperação concluída!', data.message);
        setAuthMode('login');
      }
    } catch (err: any) {
      notify('Erro de comunicação', err.message, 'error');
    }
  }

  async function handleLikePost(postId: string) {
    if (!token) {
      notify('Entre na sua conta', 'Faça login para curtir publicações.');
      setSection('auth');
      return;
    }
    const res = await fetch(`${API_URL}/posts/${postId}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await safeJson(res);
      setLikedPostIds((prev) => ({ ...prev, [postId]: Boolean(data.liked) }));
      await refreshPublicData();
    }
  }

  async function handleFollowAuthor(authorId: string, authorName: string) {
    if (!token) {
      notify('Entre na sua conta', 'Faça login para seguir criadores.');
      setSection('auth');
      return;
    }
    const res = await fetch(`${API_URL}/users/${authorId}/follow`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await safeJson(res);
    if (res.ok) {
      setFollowedAuthorIds((prev) => ({ ...prev, [authorId]: Boolean(data.following) }));
      notify(data.following ? `Agora você segue ${authorName}!` : `Você deixou de seguir ${authorName}.`);
    } else if (data.error) {
      notify('Aviso', data.error, 'error');
    }
  }

  async function handleSharePost(post: any) {
    const shareUrl =
      typeof window !== 'undefined' ? `${window.location.origin}/?video=${post.id}` : `https://mystra-psi.vercel.app/?video=${post.id}`;
    try {
      await fetch(`${API_URL}/posts/${post.id}/share`, { method: 'POST' });
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `MYSTRA — @${post.author?.username}`,
          text: post.caption,
          url: shareUrl,
        });
      } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        notify('Link copiado para compartilhar!', shareUrl);
      } else {
        notify('Link pronto para compartilhar!', shareUrl);
      }
      await refreshPublicData();
    } catch {
      notify('Link pronto para compartilhar!', shareUrl);
    }
  }

  async function handleBookmarkPost(postId: string) {
    if (!token) {
      notify('Entre na sua conta', 'Faça login para salvar nos favoritos.');
      setSection('auth');
      return;
    }
    const res = await fetch(`${API_URL}/posts/${postId}/bookmark`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await safeJson(res);
      setSavedPostIds((prev) => ({ ...prev, [postId]: Boolean(data.saved) }));
      notify(data.saved ? 'Salvo nos seus Favoritos' : 'Removido dos Favoritos');
      await refreshPublicData();
    }
  }

  async function handleAddComment(postId: string) {
    if (!token) {
      notify('Entre na sua conta', 'Faça login para comentar.');
      setCommentsModalPostId(null);
      setSection('auth');
      return;
    }
    if (!commentInput.trim()) return;
    const res = await fetch(`${API_URL}/posts/${postId}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ content: commentInput }),
    });
    if (res.ok) {
      setCommentInput('');
      notify('Comentário publicado!');
      await refreshPublicData();
    }
  }

  async function handleOpenPublicProfile(username: string) {
    try {
      const res = await fetch(`${API_URL}/users/${encodeURIComponent(username)}/profile`);
      const data = await safeJson(res);
      if (res.ok && data.profile) {
        setPublicProfile(data.profile);
      } else {
        notify('Perfil não encontrado', data.error || 'Tente novamente.', 'error');
      }
    } catch (err: any) {
      notify('Erro ao abrir perfil', err.message, 'error');
    }
  }

  async function handleUnlockExclusivePost(postId: string) {
    if (!token) {
      notify('Entre na sua conta', 'Faça login para desbloquear conteúdos exclusivos.');
      setSection('auth');
      return;
    }
    const res = await fetch(`${API_URL}/posts/${postId}/unlock`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await safeJson(res);
    if (res.ok) {
      setUnlockedPostIds((prev) => ({ ...prev, [postId]: true }));
      const c = data.commissionBreakdown;
      notify(
        'Conteúdo Exclusivo Desbloqueado!',
        `Comissão MYSTRA (${(c.appliedPercentageBps / 100).toFixed(1)}%): R$ ${(c.platformCommissionCents / 100).toFixed(2)} | Líquido Criador: R$ ${(c.creatorNetAmountCents / 100).toFixed(2)}`
      );
      await refreshAllData();
    } else {
      notify('Erro ao desbloquear', data.error || 'Tente novamente.', 'error');
    }
  }

  async function handleStartLive(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      setStartLiveModalOpen(false);
      setSection('auth');
      return;
    }
    if (!newLiveTitle.trim()) return;
    let stream: MediaStream | null = null;
    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }).catch(() => null);
      }
    } catch {
      stream = null;
    }

    const res = await fetch(`${API_URL}/lives`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title: newLiveTitle.trim(), tradition: newLiveTradition }),
    });
    const data = await safeJson(res);
    if (res.ok && data.live) {
      if (stream) setLocalCameraStream(stream);
      setSelectedLive(data.live);
      setNewLiveTitle('');
      setStartLiveModalOpen(false);
      notify(
        'MYSTRA LIVE Iniciada!',
        stream ? 'Câmera e microfone conectados ao vivo.' : 'Sala ao vivo criada com chat e presentes em tempo real.'
      );
      await refreshPublicData();
    } else {
      stream?.getTracks().forEach((t) => t.stop());
      notify('Erro ao iniciar live', data.error || 'Tente novamente.', 'error');
    }
  }

  async function handleEndLive(liveId: string) {
    if (!token) return;
    const res = await fetch(`${API_URL}/lives/${liveId}/end`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      if (localCameraStream) {
        localCameraStream.getTracks().forEach((t) => t.stop());
        setLocalCameraStream(null);
      }
      setSelectedLive(null);
      notify('Transmissão encerrada', 'Obrigado por transmitir na MYSTRA LIVE.');
      await refreshPublicData();
    }
  }

  async function handleCreateMarketplaceItem(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return setSection('auth');
    const priceCents = Math.round((parseFloat(sellPriceReais) || 0) * 100);
    const endpoint = sellKind === 'PRODUCT' ? '/marketplace/products' : '/services';
    const body =
      sellKind === 'PRODUCT'
        ? {
            title: sellTitle,
            description: sellDescription,
            category: sellCategory,
            priceCents,
            isDigital: sellIsDigital,
            productType: sellCategory.includes('Livro')
              ? 'BOOK'
              : sellCategory.includes('Curso')
              ? 'COURSE'
              : 'ESOTERIC_ITEM',
          }
        : {
            title: sellTitle,
            description: sellDescription,
            category: sellCategory,
            priceCents,
            durationMinutes: 60,
          };

    const res = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    const data = await safeJson(res);
    if (res.ok) {
      setSellTitle('');
      setSellDescription('');
      setSellModalOpen(false);
      notify(
        sellKind === 'PRODUCT' ? 'Item publicado no Marketplace!' : 'Consulta oracular publicada!',
        'Já disponível para todos os usuários da MYSTRA.'
      );
      await refreshAllData();
    } else {
      notify('Erro ao publicar item', data.error || 'Verifique os campos.', 'error');
    }
  }

  async function handleUpdateProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    const res = await fetch(`${API_URL}/users/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        displayName: editProfileName,
        bio: editProfileBio,
        tradition: editProfileTradition,
        pixKey: editProfilePix,
        documentCpfCnpj: editProfileDoc || undefined,
        isCreator: true,
      }),
    });
    const data = await safeJson(res);
    if (res.ok) {
      setCurrentUser(data.user);
      notify('Perfil e KYC atualizados!', 'Sua conta de Criador e Chave Pix foram salvas.');
      await refreshAllData();
    } else {
      notify('Erro ao atualizar perfil', data.error || 'Tente novamente.', 'error');
    }
  }

  async function handleCreateSubscriptionPlan(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    const priceCents = Math.round((parseFloat(newPlanPriceReais) || 0) * 100);
    const res = await fetch(`${API_URL}/subscriptions/plans`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name: newPlanName, description: newPlanDesc, priceCents }),
    });
    const data = await safeJson(res);
    if (res.ok) {
      setNewPlanName('');
      setNewPlanDesc('');
      notify('Clube de Assinatura criado!', 'Seus seguidores já podem assinar.');
      await refreshAllData();
    } else {
      notify('Erro ao criar plano', data.error || 'Valor mínimo R$ 5,00.', 'error');
    }
  }

  async function handleSubscribePlan(plan: any) {
    if (!token) return setSection('auth');
    const res = await fetch(`${API_URL}/subscriptions/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ planId: plan.id }),
    });
    const data = await safeJson(res);
    if (res.ok) {
      const c = data.commissionBreakdown;
      notify(
        `Assinatura Ativa: ${plan.name}!`,
        `Comissão MYSTRA (${(c.appliedPercentageBps / 100).toFixed(1)}%): R$ ${(c.platformCommissionCents / 100).toFixed(2)} | Líquido Criador: R$ ${(c.creatorNetAmountCents / 100).toFixed(2)}`
      );
      await refreshAllData();
    } else {
      notify('Erro ao assinar', data.error || 'Tente novamente.', 'error');
    }
  }

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !reportTarget) return setSection('auth');
    const res = await fetch(`${API_URL}/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        targetType: reportTarget.targetType,
        targetId: reportTarget.targetId,
        reportedUserId: reportTarget.reportedUserId,
        reasonCategory: reportCategory,
        description: reportDescription,
      }),
    });
    const data = await safeJson(res);
    if (res.ok) {
      setReportTarget(null);
      setReportDescription('');
      notify('Denúncia enviada à Moderação', 'Nossa equipe humana analisará o caso com prioridade.');
    } else {
      notify('Erro ao enviar denúncia', data.error || 'Descreva o motivo.', 'error');
    }
  }

  async function handleModerateReport(reportId: string, status: 'ACTION_TAKEN' | 'DISMISSED') {
    if (!token) return;
    const notes = modDecisionNotes[reportId]?.trim();
    if (!notes) {
      notify('Justificativa obrigatória', 'Escreva a justificativa humana da decisão antes de concluir.', 'error');
      return;
    }
    const res = await fetch(`${API_URL}/admin/reports/${reportId}/moderate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status, decisionNotes: notes }),
    });
    if (res.ok) {
      notify('Decisão registrada com sucesso!', 'Operação gravada no Log de Auditoria.');
      await refreshAllData();
    }
  }

  async function handleSendGift(gift: any) {
    if (!token || !giftModalTarget) return setSection('auth');

    const res = await fetch(`${API_URL}/gifts/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        giftCode: gift.code,
        receiverId: giftModalTarget.receiverId,
        liveStreamId: giftModalTarget.liveStreamId,
        postId: giftModalTarget.postId,
        quantity: 1,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      notify('Não foi possível enviar o presente', data.error, 'error');
      return;
    }

    setGiftBurst({
      emoji: gift.iconEmoji,
      name: gift.name,
      sender: currentUser?.displayName || 'Você',
    });
    setTimeout(() => setGiftBurst(null), 3500);

    const calc = data.commissionCalc;
    notify(
      `Presente Enviado: ${gift.iconEmoji} ${gift.name}!`,
      `Criador recebeu R$ ${(calc.creatorNetAmountCents / 100).toFixed(2)} | Comissão MYSTRA (${(calc.appliedPercentageBps / 100).toFixed(1)}%): R$ ${(calc.platformCommissionCents / 100).toFixed(2)}`
    );
    setGiftModalTarget(null);
    await refreshAllData();
  }

  async function handleBuyCoins(coinsAmount: number) {
    if (!token) return setSection('auth');
    const res = await fetch(`${API_URL}/wallet/buy-coins`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ coinsAmount, paymentMethod: 'PIX' }),
    });
    const data = await res.json();
    if (res.ok) {
      notify(
        `Recarga de +${coinsAmount} Mystra Coins Confirmada! coins`,
        `Saldo atual: ${data.wallet.coinBalance} moedas disponíveis para presentes.`
      );
      await refreshAllData();
    } else {
      notify('Erro na recarga', data.error, 'error');
    }
  }

  async function handleSendLiveChat(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !selectedLive || !liveChatInput.trim()) return;
    const res = await fetch(`${API_URL}/lives/${selectedLive.id}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ message: liveChatInput }),
    });
    if (res.ok) {
      setLiveChatInput('');
      await refreshPublicData();
    }
  }

  function stopCameraStream() {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current = null;
    }
    setIsRecording(false);
    setRecordingSeconds(0);
    setCameraOpen(false);
  }

  async function handleOpenCamera() {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      notify('Câmera indisponível', 'Use HTTPS ou escolha um vídeo/foto diretamente da galeria.', 'error');
      return;
    }
    try {
      stopCameraStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: pubMediaType === 'VIDEO',
      });
      cameraStreamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (cameraVideoRef.current) {
          cameraVideoRef.current.srcObject = stream;
          cameraVideoRef.current.play().catch(() => {});
        }
      }, 80);
    } catch {
      notify('Permissão de câmera negada', 'Autorize o acesso à câmera no navegador para gravar.', 'error');
    }
  }

  function handleStartRecording() {
    const stream = cameraStreamRef.current;
    if (!stream || typeof MediaRecorder === 'undefined') {
      notify('Gravação indisponível neste navegador', 'Selecione um vídeo da galeria.', 'error');
      return;
    }
    recordedChunksRef.current = [];
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
      ? 'video/webm;codecs=vp8'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType });
    mediaRecorderRef.current = recorder;
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) recordedChunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
      if (blob.size > 16 * 1024 * 1024) {
        notify('Vídeo muito grande', 'Grave um clipe de até 16 MB.', 'error');
        stopCameraStream();
        return;
      }
      const recordedFile = new File([blob], `mystra_cam_${Date.now()}.webm`, { type: 'video/webm' });
      setPubMediaType('VIDEO');
      setPubFile(recordedFile);
      setPubPreviewUrl(URL.createObjectURL(recordedFile));
      stopCameraStream();
      notify('Vídeo gravado com sucesso!', 'Adicione a legenda e publique no feed.');
    };
    recorder.start(250);
    setIsRecording(true);
    setRecordingSeconds(0);
    recordingTimerRef.current = setInterval(() => {
      setRecordingSeconds((prev) => {
        if (prev + 1 >= 60) {
          recorder.stop();
          return 60;
        }
        return prev + 1;
      });
    }, 1000);
  }

  function handleStopRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  }

  function handleCapturePhoto() {
    const videoEl = cameraVideoRef.current;
    if (!videoEl) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoEl.videoWidth || 720;
    canvas.height = videoEl.videoHeight || 1280;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const imgFile = new File([blob], `mystra_foto_${Date.now()}.jpg`, { type: 'image/jpeg' });
        setPubMediaType('IMAGE');
        setPubFile(imgFile);
        setPubPreviewUrl(URL.createObjectURL(imgFile));
        stopCameraStream();
        notify('Foto capturada!', 'Pronta para publicar no feed MYSTRA.');
      },
      'image/jpeg',
      0.88
    );
  }

  function handleSelectMediaFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      notify('Formato inválido', 'Escolha um vídeo (MP4, MOV, WEBM) ou foto (JPG, PNG, WEBP).', 'error');
      return;
    }
    if (isVideo && file.size > 16 * 1024 * 1024) {
      notify('Vídeo muito grande', 'Escolha um vídeo curto de até 16 MB.', 'error');
      return;
    }
    setPubMediaType(isVideo ? 'VIDEO' : 'IMAGE');
    setPubFile(file);
    const localUrl = URL.createObjectURL(file);
    setPubPreviewUrl(localUrl);
  }

  async function handlePublishPost(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      notify('Faça login para publicar', 'Entre ou crie sua conta gratuita na MYSTRA.');
      setSection('auth');
      return;
    }
    if (!pubFile) {
      notify('Selecione um vídeo ou foto', 'Toque na área de upload para escolher um vídeo ou foto da galeria.', 'error');
      return;
    }

    setUploadingMedia(true);
    try {
      const payload = await prepareMediaPayload(pubFile);
      const uploadRes = await fetch(`${API_URL}/media/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const uploadData = await safeJson(uploadRes);
      if (!uploadRes.ok) {
        notify('Erro no upload da mídia', uploadData.error || 'Tente um arquivo menor.', 'error');
        return;
      }

      const priceCents = Math.round((parseFloat(pubPriceReais || '0') || 0) * 100);
      const res = await fetch(`${API_URL}/posts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          caption: pubCaption,
          mediaType: uploadData.mediaType,
          videoUrl: uploadData.mediaType === 'VIDEO' ? uploadData.url : null,
          thumbnailUrl: uploadData.mediaType === 'IMAGE' ? uploadData.url : undefined,
          traditionTag: pubTradition,
          locationName: pubLocation,
          visibility: priceCents > 0 ? 'PAY_PER_VIEW' : pubVisibility,
          priceCents,
        }),
      });
      const data = await safeJson(res);
      if (res.ok) {
        setPubCaption('');
        setPubFile(null);
        setPubPreviewUrl(null);
        notify(
          uploadData.mediaType === 'VIDEO' ? 'Vídeo publicado no Feed!' : 'Foto publicada no Feed!',
          'Sua publicação já está disponível para toda a comunidade MYSTRA.'
        );
        await refreshAllData();
        setSection('feed');
        setActivePostIndex(0);
      } else {
        notify('Erro ao publicar', data.error || 'Tente novamente.', 'error');
      }
    } catch (err: any) {
      notify('Erro no upload', err.message || 'Falha ao enviar arquivo.', 'error');
    } finally {
      setUploadingMedia(false);
    }
  }

  async function handleBuyMarketplaceProduct(product: any) {
    if (!token) return setSection('auth');
    const res = await fetch(`${API_URL}/marketplace/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ productId: product.id, quantity: 1, paymentMethod: 'PIX' }),
    });
    const data = await res.json();
    if (res.ok) {
      const c = data.commissionBreakdown;
      notify(
        `Compra Confirmada: ${product.title}`,
        `Bruto: R$ ${(c.grossAmountCents / 100).toFixed(2)} | Comissão MYSTRA (${(c.appliedPercentageBps / 100).toFixed(1)}%): R$ ${(c.platformCommissionCents / 100).toFixed(2)} | Líquido Vendedor: R$ ${(c.creatorNetAmountCents / 100).toFixed(2)}`
      );
      await refreshAllData();
    } else {
      notify('Erro na compra', data.error, 'error');
    }
  }

  async function handleBookConsultation(service: any) {
    if (!token) return setSection('auth');
    const res = await fetch(`${API_URL}/services/${service.id}/book`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({}),
    });
    const data = await res.json();
    if (res.ok) {
      const c = data.commissionBreakdown;
      notify(
        `Consulta Agendada: ${service.title}`,
        `Sala virtual gerada! Comissão MYSTRA (${(c.appliedPercentageBps / 100).toFixed(1)}%): R$ ${(c.platformCommissionCents / 100).toFixed(2)} | Líquido Oraculista: R$ ${(c.creatorNetAmountCents / 100).toFixed(2)}`
      );
      await refreshAllData();
    } else {
      notify('Erro ao agendar', data.error, 'error');
    }
  }

  async function handleRequestPixPayout(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    const amountCents = Math.round((parseFloat(payoutAmountReais) || 0) * 100);
    const res = await fetch(`${API_URL}/wallet/payout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        amountCents,
        pixKey: payoutPixKey,
        pixKeyType: 'EMAIL',
      }),
    });
    const data = await res.json();
    if (res.ok) {
      notify(
        `Saque Pix de R$ ${(amountCents / 100).toFixed(2)} Solicitado!`,
        `Chave Pix destino: ${payoutPixKey}. Acompanhe na sua carteira ou aprove no Painel Admin.`
      );
      await refreshAllData();
    } else {
      notify('Não foi possível solicitar o saque', data.error, 'error');
    }
  }

  async function handleUpdateCommissionRule(ruleId: string) {
    if (!token) return;
    const percentageBps = Math.round((parseFloat(editingPercent) || 0) * 100);
    const fixedFeeCents = Math.round((parseFloat(editingFixedReais) || 0) * 100);

    const res = await fetch(`${API_URL}/admin/commission-rules/${ruleId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ percentageBps, fixedFeeCents }),
    });
    const data = await res.json();
    if (res.ok) {
      notify(
        'Regra de Comissão Atualizada em Tempo Real! ⚡',
        `${data.rule.name}: ${(data.rule.percentageBps / 100).toFixed(2)}% + R$ ${(data.rule.fixedFeeCents / 100).toFixed(2)} fixo.`
      );
      setEditingRuleId(null);
      await refreshAllData();
    } else {
      notify('Erro ao salvar comissão', data.error, 'error');
    }
  }

  async function handleProcessAdminPayout(payoutId: string, action: 'APPROVE' | 'REJECT') {
    if (!token) return;
    const res = await fetch(`${API_URL}/admin/payouts/${payoutId}/process`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      notify(
        action === 'APPROVE' ? 'Repasse Pix Aprovado e Liquidado!' : 'Saque Rejeitado e Estornado à Carteira'
      );
      await refreshAllData();
    }
  }

  const currentPost = posts[activePostIndex] || posts[0];

  return (
    <div className="min-h-screen bg-[#07050A] text-[#F8F5FF] flex flex-col md:flex-row">
      {/* TOAST DE NOTIFICAÇÃO EM TEMPO REAL */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 max-w-md px-5 py-4 rounded-2xl shadow-2xl border backdrop-blur-xl transition-all ${
            toast.type === 'error'
              ? 'bg-red-950/95 border-red-500 text-red-100'
              : 'bg-[#110D1A]/95 border-[#D4AF37] text-[#F8F5FF]'
          }`}
        >
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm text-[#F5D061]">{toast.title}</p>
              {toast.subtitle && <p className="text-xs text-[#D1C7E0] mt-1">{toast.subtitle}</p>}
            </div>
          </div>
        </div>
      )}

      {/* ANIMAÇÃO DE PRESENTE MÍSTICO NA TELA */}
      {giftBurst && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
          <div className="animate-gift-burst bg-gradient-to-b from-[#2E1065]/95 to-[#110D1A]/95 border-2 border-[#D4AF37] px-10 py-8 rounded-3xl shadow-[0_0_80px_rgba(212,175,55,0.6)] text-center">
            <div className="text-7xl mb-3">{giftBurst.emoji}</div>
            <p className="text-xs uppercase tracking-widest text-[#F5D061] font-bold">Presente Místico Enviado!</p>
            <h3 className="text-2xl font-extrabold text-white mt-1">{giftBurst.name}</h3>
            <p className="text-sm text-[#A79EB8] mt-1">Por {giftBurst.sender}</p>
          </div>
        </div>
      )}

      {/* SIDEBAR ESQUERDA (DESKTOP/TABLET) — DESIGN MÍSTICO LUXURY MYSTRA */}
      <aside className="w-full md:w-72 md:h-screen md:sticky md:top-0 bg-[#0C0814]/95 backdrop-blur-xl border-b md:border-b-0 md:border-r border-[#D4AF37]/20 flex flex-col justify-between shrink-0">
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Logotipo Oficial MYSTRA com Emblema Dourado */}
          <div className="p-5 border-b border-[#D4AF37]/20 flex items-center justify-between">
            <button onClick={() => setSection('splash')} className="flex items-center gap-3.5 text-left group">
              <div className="w-11 h-11 rounded-2xl overflow-hidden border border-[#D4AF37]/80 shadow-[0_0_24px_rgba(212,175,55,0.28)] group-hover:scale-105 transition">
                <img src="/icon.png" alt="MYSTRA" className="w-full h-full object-cover" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold tracking-[0.22em] mystra-gold-text leading-none">
                  MYSTRA
                </h1>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#9E92B5] mt-1">
                  Santuário Social
                </p>
              </div>
            </button>
          </div>

          {/* Card do Usuário Logado ou Botão Entrar / Google */}
          <div className="p-4 border-b border-[#2E1065]/50 bg-[#06040A]/60">
            {currentUser ? (
              <div>
                <div className="flex items-center gap-3">
                  <img
                    src={
                      currentUser.avatarUrl ||
                      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'
                    }
                    alt={currentUser.displayName}
                    className="w-11 h-11 rounded-full object-cover border border-[#D4AF37]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="font-semibold text-sm truncate text-[#F6F1FF]">{currentUser.displayName}</p>
                      {currentUser.isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <p className="text-xs text-[#9E92B5] truncate">
                        @{currentUser.username}
                      </p>
                      {['OWNER', 'ADMIN', 'FINANCE', 'MODERATOR'].includes(currentUser.role) && (
                        <span className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#D4AF37] text-[#06040A]">
                          ADMIN • {currentUser.role}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={handleLogout}
                    title="Sair da conta"
                    className="p-2 rounded-xl bg-white/5 hover:bg-rose-950/60 border border-white/10 hover:border-rose-500/40 text-[#9E92B5] hover:text-rose-300 transition"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={1.6} />
                  </button>
                </div>

                {/* Saldo Rápido de Moedas e Carteira */}
                <div className="grid grid-cols-2 gap-2 mt-3">
                  <button
                    onClick={() => setSection('wallet')}
                    className="bg-[#160F24] hover:bg-[#23143B] border border-[#D4AF37]/25 rounded-xl p-2.5 text-left transition"
                  >
                    <p className="text-[10px] text-[#9E92B5] uppercase tracking-wider flex items-center gap-1">
                      <Coins className="w-3 h-3 text-[#D4AF37]" strokeWidth={1.6} /> Moedas
                    </p>
                    <p className="text-sm font-bold text-[#F5D061] mt-0.5">
                      {walletData?.coinBalance ?? currentUser.wallet?.coinBalance ?? 0}
                    </p>
                  </button>
                  <button
                    onClick={() => setSection('wallet')}
                    className="bg-[#160F24] hover:bg-[#23143B] border border-[#D4AF37]/25 rounded-xl p-2.5 text-left transition"
                  >
                    <p className="text-[10px] text-[#9E92B5] uppercase tracking-wider flex items-center gap-1">
                      <Wallet className="w-3 h-3 text-emerald-400" strokeWidth={1.6} /> Saldo Pix
                    </p>
                    <p className="text-sm font-bold text-emerald-400 mt-0.5">
                      R$ {((walletData?.availableBalanceCents || 0) / 100).toFixed(2)}
                    </p>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  onClick={() => setSection('auth')}
                  className="w-full py-2.5 px-4 rounded-xl mystra-gold-gradient text-[#06040A] font-bold text-xs tracking-wide shadow-lg hover:brightness-110 transition"
                >
                  Entrar ou Criar Conta
                </button>
                <button
                  onClick={handleGoogleLogin}
                  disabled={googleLoading}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#160F24] hover:bg-[#221638] border border-[#D4AF37]/30 text-[#F6F1FF] font-semibold text-xs flex items-center justify-center gap-2 transition"
                >
                  <GoogleLogoSvg className="w-4 h-4" />
                  <span>{googleLoading ? 'Conectando...' : 'Continuar com Google'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Menu de Navegação Principal — Ícones Minimalistas Dourados */}
          <nav className="p-3 space-y-1 overflow-x-auto md:overflow-y-auto md:flex-1 flex md:block gap-1">
            {[
              ...(currentUser && ['OWNER', 'ADMIN', 'FINANCE', 'MODERATOR'].includes(currentUser.role)
                ? [{ id: 'admin', label: 'Painel Admin', icon: Sliders, highlight: true, badge: 'PROPRIETÁRIO' }]
                : []),
              { id: 'feed', label: 'Feed de Vídeos', icon: Play },
              { id: 'lives', label: 'MYSTRA LIVE', icon: Radio, badge: `${lives.length} AO VIVO` },
              { id: 'communities', label: 'Comunidades', icon: Users },
              { id: 'temples', label: 'Templos & Terreiros', icon: Landmark },
              { id: 'events', label: 'Eventos & Giras', icon: Calendar },
              { id: 'marketplace', label: 'Marketplace & Oráculos', icon: ShoppingBag },
              { id: 'publish', label: 'Publicar Conteúdo', icon: PlusCircle },
              { id: 'messages', label: 'Mensagens', icon: MessageCircle },
              { id: 'notifications', label: 'Notificações', icon: Bell },
              { id: 'wallet', label: 'Carteira & Pix', icon: Wallet },
              { id: 'profile', label: 'Perfil & Clubes', icon: Crown },
              { id: 'legal', label: 'Políticas & Regras', icon: FileText },
              { id: 'splash', label: 'Sobre a MYSTRA', icon: Compass },
            ].map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSection(item.id as MainSection)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-r from-[#2E1065]/90 to-[#1A1228] text-[#FCE39A] border border-[#D4AF37]/50 shadow-lg'
                      : item.highlight
                      ? 'text-[#F5D061] hover:bg-[#1A1228] border border-[#D4AF37]/20'
                      : 'text-[#C6BCD8] hover:bg-[#160F24] hover:text-white border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 ${active ? 'text-[#D4AF37]' : 'text-[#8C7FA6]'}`}
                      strokeWidth={1.65}
                    />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[9px] font-bold tracking-wider px-2 py-0.5 rounded-full bg-rose-600/90 text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Rodapé da Sidebar */}
        <div className="hidden md:block p-4 border-t border-[#D4AF37]/15 text-[11px] text-[#8C7FA6] shrink-0">
          <div className="flex items-center justify-between">
            <span>Ecossistema MYSTRA</span>
            {apiStatus === 'online' ? (
              <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Online
              </span>
            ) : apiStatus === 'connecting' ? (
              <span className="text-[#F5D061] font-semibold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F5D061] animate-pulse" /> Conectando...
              </span>
            ) : (
              <button
                onClick={() => refreshPublicData()}
                className="text-rose-400 font-semibold underline"
              >
                Reconectar
              </button>
            )}
          </div>
          <p className="mt-1 text-[10px] text-[#8C7FA6]/75">
            Web • Android • iOS Unificados
          </p>
        </div>
      </aside>

      {/* ÁREA CENTRAL DE CONTEÚDO */}
      <main className="flex-1 min-w-0 overflow-y-auto pb-20 md:pb-6">
        {/* BARRA SUPERIOR DE GOVERNANÇA ADMIN (VISÍVEL APENAS PARA ADMINISTRADORES) */}
        {currentUser && ['OWNER', 'ADMIN', 'FINANCE', 'MODERATOR'].includes(currentUser.role) && (
          <div className="sticky top-0 z-30 bg-[#140B24]/95 backdrop-blur-md border-b border-[#D4AF37]/40 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-[#D4AF37] text-[#06040A] text-[10px] font-black uppercase tracking-wider">
                Modo Administrador ({currentUser.role})
              </span>
              <span className="text-xs text-[#E6DCF5] hidden sm:inline">
                {(adminData?.users || []).filter((u: any) => !u.isDemoData).length} contas reais cadastradas •{' '}
                {adminData?.kpis?.totalUsers || 0} totais
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => {
                  setSection('admin');
                  setAdminTab('overview');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#2E1065] hover:bg-[#3B1682] border border-[#D4AF37]/40 text-[#F5D061] text-xs font-bold transition"
              >
                Dashboard Admin
              </button>
              <button
                onClick={() => {
                  setSection('admin');
                  setAdminTab('users');
                }}
                className="px-3 py-1.5 rounded-lg mystra-gold-gradient text-[#06040A] text-xs font-extrabold transition"
              >
                Ver Usuários ({adminData?.users?.length || 0})
              </button>
              <button
                onClick={() => {
                  setSection('admin');
                  setAdminTab('payouts');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#1C142B] border border-white/15 text-white text-xs font-semibold hover:border-[#D4AF37]/50 transition"
              >
                Saques Pix
              </button>
            </div>
          </div>
        )}
        {/* ===================================================================
            TELA 1: SPLASH SCREEN & IDENTIDADE VISUAL MYSTRA
           =================================================================== */}
        {section === 'splash' && (
          <div className="min-h-screen flex items-center justify-center p-6">
            <div className="max-w-md w-full mystra-card border-[#D4AF37]/45 rounded-[36px] p-9 text-center relative overflow-hidden">
              <div className="w-28 h-28 mx-auto rounded-[28px] overflow-hidden border-2 border-[#D4AF37] shadow-[0_0_50px_rgba(212,175,55,0.35)] mb-6">
                <img src="/icon.png" alt="Emblema MYSTRA" className="w-full h-full object-cover" />
              </div>
              <h1 className="font-display text-4xl font-bold tracking-[0.28em] mystra-gold-text">
                MYSTRA
              </h1>
              <p className="font-display text-base text-[#F6F1FF] mt-3 leading-relaxed">
                Conectando almas, templos, terreiros, covens e tradições.
              </p>
              <p className="text-xs text-[#9E92B5] mt-3 leading-relaxed">
                Umbanda • Quimbanda &amp; Kimbanda • Candomblé • Luciferianismo • Satanismo • Bruxaria • Wicca • Ocultismo • Esoterismo • Cartomancia &amp; Oráculos
              </p>

              <div className="mt-8 space-y-3">
                <button
                  onClick={() => setSection('feed')}
                  className="w-full py-3.5 rounded-2xl mystra-gold-gradient text-[#06040A] font-extrabold text-sm tracking-wide shadow-lg hover:brightness-110 transition"
                >
                  Explorar Feed Gratuitamente
                </button>
                <button
                  onClick={handleGoogleLogin}
                  disabled={googleLoading}
                  className="w-full py-3.5 rounded-2xl bg-white hover:bg-neutral-100 text-neutral-900 font-bold text-sm flex items-center justify-center gap-3 shadow-md transition"
                >
                  <GoogleLogoSvg className="w-5 h-5" />
                  <span>{googleLoading ? 'Conectando ao Google...' : 'Continuar com Google'}</span>
                </button>
                <button
                  onClick={() => setSection('auth')}
                  className="w-full py-3 rounded-2xl bg-[#160F24] border border-[#D4AF37]/35 text-[#F5D061] font-semibold text-xs hover:bg-[#23143B] transition"
                >
                  Entrar ou Cadastrar com E-mail e Senha
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            TELA 2: LOGIN, CADASTRO, CONTINUAR COM GOOGLE & RECUPERAÇÃO
           =================================================================== */}
        {section === 'auth' && (
          <div className="min-h-screen flex items-center justify-center p-6">
            <div className="max-w-md w-full mystra-card border-[#D4AF37]/40 rounded-[32px] p-8">
              <div className="text-center mb-6">
                <div className="w-20 h-20 mx-auto rounded-2xl overflow-hidden border border-[#D4AF37] shadow-[0_0_30px_rgba(212,175,55,0.28)] mb-4">
                  <img src="/icon.png" alt="MYSTRA" className="w-full h-full object-cover" />
                </div>
                <h2 className="font-display text-3xl font-bold tracking-[0.22em] mystra-gold-text">MYSTRA</h2>
                <p className="text-xs text-[#9E92B5] mt-1.5">
                  {authMode === 'login'
                    ? 'Entre na sua conta para interagir, criar e monetizar'
                    : authMode === 'register'
                    ? 'Crie sua conta gratuita ou de Criador de Conteúdo'
                    : 'Recupere o acesso à sua conta'}
                </p>
              </div>

              {authMode !== 'recover' && (
                <>
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={googleLoading}
                    className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-neutral-100 text-neutral-900 font-bold text-sm flex items-center justify-center gap-3 shadow-md transition mb-5"
                  >
                    <GoogleLogoSvg className="w-5 h-5" />
                    <span>{googleLoading ? 'Conectando ao Google...' : 'Continuar com Google'}</span>
                  </button>

                  <div className="flex items-center gap-3 mb-5">
                    <div className="h-px flex-1 bg-[#D4AF37]/20" />
                    <span className="text-[11px] uppercase tracking-widest text-[#8C7FA6]">ou com e-mail</span>
                    <div className="h-px flex-1 bg-[#D4AF37]/20" />
                  </div>
                </>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                <div>
                  <label className="text-xs text-[#A79EB8] block mb-1">E-mail ou Nome de Usuário</label>
                  <input
                    type="text"
                    value={authIdentifier}
                    onChange={(e) => setAuthIdentifier(e.target.value)}
                    placeholder="seu@email.com ou @usuario"
                    className="w-full bg-[#1C142B] border border-[#D4AF37]/30 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                    required
                  />
                </div>

                {authMode === 'register' && (
                  <>
                    <div>
                      <label className="text-xs text-[#A79EB8] block mb-1">Nome de Exibição / Nome Sacerdotal</label>
                      <input
                        type="text"
                        value={authDisplayName}
                        onChange={(e) => setAuthDisplayName(e.target.value)}
                        placeholder="Ex: Mãe Janaína / Mestre Rafael"
                        className="w-full bg-[#1C142B] border border-[#D4AF37]/30 rounded-xl px-4 py-3 text-sm text-white"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs text-[#A79EB8] block mb-1">Tradição / Afinidade Espiritual</label>
                      <input
                        type="text"
                        value={authTradition}
                        onChange={(e) => setAuthTradition(e.target.value)}
                        placeholder="Ex: Umbanda, Bruxaria, Quimbanda, Tarot..."
                        className="w-full bg-[#1C142B] border border-[#D4AF37]/30 rounded-xl px-4 py-3 text-sm text-white"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs text-[#D1C7E0] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={authIsCreator}
                        onChange={(e) => setAuthIsCreator(e.target.checked)}
                        className="accent-[#D4AF37]"
                      />
                      Ativar Conta de Criador de Conteúdo (Gratuito para publicar e fazer lives)
                    </label>
                  </>
                )}

                <div>
                  <label className="text-xs text-[#A79EB8] block mb-1">
                    {authMode === 'recover' ? 'Nova Senha (mín. 6 caracteres)' : 'Senha'}
                  </label>
                  <input
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full bg-[#1C142B] border border-[#D4AF37]/30 rounded-xl px-4 py-3 text-sm text-white"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F5D061] text-black font-extrabold text-sm shadow-lg"
                >
                  {authMode === 'login'
                    ? 'Entrar'
                    : authMode === 'register'
                    ? 'Criar Conta na MYSTRA'
                    : 'Redefinir Senha'}
                </button>
              </form>

              <div className="mt-5 flex flex-col gap-2 text-center text-xs text-[#A79EB8]">
                {authMode !== 'recover' && (
                  <button onClick={() => setAuthMode('recover')} className="hover:text-[#F5D061]">
                    Esqueci minha senha
                  </button>
                )}
                {authMode === 'login' ? (
                  <button onClick={() => setAuthMode('register')} className="text-[#F5D061] font-semibold">
                    Não tem uma conta? Cadastre-se gratuitamente
                  </button>
                ) : (
                  <button onClick={() => setAuthMode('login')} className="text-[#F5D061] font-semibold">
                    Já possui conta? Entrar
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            TELA 3: FEED VERTICAL DE VÍDEOS CURTOS ESTILO TIKTOK (Ref. Imagem 3 e 16)
           =================================================================== */}
        {section === 'feed' && (
          <div className="p-4 md:p-6 max-w-6xl mx-auto">
            {/* Barra Superior de Busca e Filtro Universal de Tradições */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2 overflow-x-auto lg:flex-wrap pb-2 lg:pb-0 min-w-0 flex-1">
                {traditionsList.map((trad) => (
                  <button
                    key={trad}
                    onClick={() => {
                      setSelectedTradition(trad);
                      setActivePostIndex(0);
                      refreshPublicData(trad, searchQuery);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition border ${
                      selectedTradition === trad
                        ? 'bg-[#D4AF37] text-black border-[#D4AF37]'
                        : 'bg-[#110D1A] text-[#D1C7E0] border-[#D4AF37]/25 hover:border-[#D4AF37]'
                    }`}
                  >
                    {trad}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-[#A79EB8] absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    refreshPublicData(selectedTradition, e.target.value);
                  }}
                  placeholder="Buscar vídeos, #hashtags, tradições..."
                  className="w-full bg-[#110D1A] border border-[#D4AF37]/30 rounded-full pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            {currentPost ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Player Vertical Estilo TikTok (9:16) — Arraste pra cima/baixo + Duplo Toque + Fotos & Vídeos Reais */}
                <div className="lg:col-span-7 flex flex-col items-center">
                  <div
                    className="relative w-full max-w-[420px] aspect-[9/16] rounded-[32px] overflow-hidden bg-black border-2 border-[#D4AF37]/40 shadow-[0_0_50px_rgba(0,0,0,0.9)] select-none"
                    onTouchStart={(e) => setTouchStartY(e.touches[0].clientY)}
                    onTouchEnd={(e) => {
                      if (touchStartY === null) return;
                      const deltaY = touchStartY - e.changedTouches[0].clientY;
                      if (deltaY > 55) {
                        setActivePostIndex((prev) => (prev + 1 < posts.length ? prev + 1 : 0));
                      } else if (deltaY < -55) {
                        setActivePostIndex((prev) => (prev > 0 ? prev - 1 : posts.length - 1));
                      }
                      setTouchStartY(null);
                    }}
                    onDoubleClick={() => {
                      setHeartBurst(true);
                      setTimeout(() => setHeartBurst(false), 750);
                      handleLikePost(currentPost.id);
                    }}
                  >
                    {currentPost.mediaType === 'IMAGE' || !currentPost.videoUrl || failedVideoIds[currentPost.id] ? (
                      <img
                        src={currentPost.thumbnailUrl || currentPost.videoUrl}
                        alt={currentPost.caption}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <video
                        key={currentPost.id}
                        src={currentPost.videoUrl}
                        poster={currentPost.thumbnailUrl}
                        className="w-full h-full object-cover"
                        autoPlay
                        loop
                        muted={isMuted}
                        playsInline
                        onClick={(e) => {
                          const vid = e.currentTarget;
                          if (vid.paused) vid.play();
                          else vid.pause();
                        }}
                        onError={() =>
                          setFailedVideoIds((prev) => ({ ...prev, [currentPost.id]: true }))
                        }
                      />
                    )}

                    {/* Animação de Coração no Duplo Toque (Igual TikTok) */}
                    {heartBurst && (
                      <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-30">
                        <Heart className="w-24 h-24 text-rose-500 fill-rose-500 animate-ping" />
                      </div>
                    )}

                    {/* Topo do Player: Para Você | Seguindo | Som | Tradição */}
                    <div className="absolute top-4 inset-x-4 flex items-center justify-between z-20">
                      <div className="flex items-center gap-3 bg-black/65 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/15">
                        <button
                          onClick={() => {
                            setFeedTab('for_you');
                            setActivePostIndex(0);
                            refreshPublicData(selectedTradition, searchQuery, 'for_you');
                          }}
                          className={`text-xs font-bold transition ${
                            feedTab === 'for_you'
                              ? 'text-[#F5D061] border-b-2 border-[#D4AF37] pb-0.5'
                              : 'text-white/70 hover:text-white'
                          }`}
                        >
                          Para você
                        </button>
                        <button
                          onClick={() => {
                            if (!currentUser) {
                              notify('Entre na sua conta', 'Faça login para ver publicações de quem você segue.');
                              setSection('auth');
                              return;
                            }
                            setFeedTab('following');
                            setActivePostIndex(0);
                            refreshPublicData(selectedTradition, searchQuery, 'following', currentUser);
                          }}
                          className={`text-xs font-bold transition ${
                            feedTab === 'following'
                              ? 'text-[#F5D061] border-b-2 border-[#D4AF37] pb-0.5'
                              : 'text-white/70 hover:text-white'
                          }`}
                        >
                          Seguindo
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {currentPost.mediaType !== 'IMAGE' && currentPost.videoUrl && !failedVideoIds[currentPost.id] && (
                          <button
                            onClick={() => setIsMuted((m) => !m)}
                            title={isMuted ? 'Ativar som' : 'Silenciar'}
                            className="w-8 h-8 rounded-full bg-black/65 border border-white/20 flex items-center justify-center text-white hover:border-[#D4AF37]"
                          >
                            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#F5D061]" />}
                          </button>
                        )}
                        <button
                          onClick={() =>
                            setReportTarget({
                              targetType: 'POST',
                              targetId: currentPost.id,
                              reportedUserId: currentPost.author?.id,
                              label: `Publicação de @${currentPost.author?.username}`,
                            })
                          }
                          title="Denunciar conteúdo"
                          className="w-8 h-8 rounded-full bg-black/65 border border-white/20 flex items-center justify-center text-white/80 hover:border-rose-500 hover:text-rose-400"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#2E1065]/90 border border-[#D4AF37]/50 text-[#F5D061] max-w-[125px] truncate">
                          {currentPost.traditionTag}
                        </span>
                      </div>
                    </div>

                    {/* Botões Laterais Direitos do TikTok (Seguir, Curtir, Comentar, Presentear, Salvar, Compartilhar) */}
                    <div className="absolute right-3 bottom-20 flex flex-col items-center gap-3.5 z-20">
                      {/* Avatar + Botão Seguir (Igual TikTok) */}
                      <button
                        onClick={() => handleFollowAuthor(currentPost.author.id, currentPost.author.displayName)}
                        className="relative flex flex-col items-center mb-1 group"
                        title="Seguir criador"
                      >
                        <img
                          src={
                            currentPost.author?.avatarUrl ||
                            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
                          }
                          alt={currentPost.author?.displayName}
                          className="w-12 h-12 rounded-full border-2 border-[#D4AF37] object-cover shadow-lg"
                        />
                        <span
                          className={`-mt-2.5 w-6 h-6 rounded-full flex items-center justify-center border-2 border-[#06040A] transition ${
                            followedAuthorIds[currentPost.author.id]
                              ? 'bg-emerald-500 text-black'
                              : 'bg-rose-600 text-white group-hover:scale-110'
                          }`}
                        >
                          {followedAuthorIds[currentPost.author.id] ? (
                            <UserCheck className="w-3.5 h-3.5" />
                          ) : (
                            <UserPlus className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </button>

                      {/* Curtir */}
                      <button
                        onClick={() => handleLikePost(currentPost.id)}
                        className="flex flex-col items-center group"
                        aria-label="Curtir"
                      >
                        <div
                          className={`w-12 h-12 rounded-full bg-black/65 border flex items-center justify-center transition ${
                            likedPostIds[currentPost.id]
                              ? 'border-rose-500 bg-rose-950/70 scale-105'
                              : 'border-white/20 group-hover:border-rose-500'
                          }`}
                        >
                          <Heart
                            className={`w-6 h-6 transition ${
                              likedPostIds[currentPost.id]
                                ? 'text-rose-500 fill-rose-500'
                                : 'text-rose-500 fill-rose-500/70'
                            }`}
                          />
                        </div>
                        <span className="text-xs font-bold mt-1 drop-shadow">{currentPost.likesCount}</span>
                      </button>

                      {/* Comentários — ABRE GAVETA MODAL ESTILO TIKTOK! */}
                      <button
                        onClick={() => setCommentsModalPostId(currentPost.id)}
                        className="flex flex-col items-center group"
                        aria-label="Abrir comentários"
                      >
                        <div className="w-12 h-12 rounded-full bg-black/65 border border-white/20 group-hover:border-[#D4AF37] flex items-center justify-center transition">
                          <MessageCircle className="w-6 h-6 text-white" />
                        </div>
                        <span className="text-xs font-bold mt-1 drop-shadow">{currentPost.commentsCount}</span>
                      </button>

                      {/* Enviar Presente Virtual (Rosa, Tridente de Exu, Bode, Dragão...) */}
                      <button
                        onClick={() =>
                          setGiftModalTarget({
                            receiverId: currentPost.author.id,
                            receiverName: currentPost.author.displayName,
                            postId: currentPost.id,
                          })
                        }
                        className="flex flex-col items-center group"
                        aria-label="Enviar presente"
                      >
                        <div className="w-12 h-12 rounded-full bg-gradient-to-b from-[#2E1065] to-[#D4AF37] border-2 border-[#F5D061] flex items-center justify-center shadow-[0_0_20px_rgba(212,175,55,0.6)] group-hover:scale-110 transition">
                          <Gift className="w-6 h-6 text-black" />
                        </div>
                        <span className="text-[11px] font-extrabold text-[#F5D061] mt-1 drop-shadow">
                          {currentPost.giftsTotalCoins} coins
                        </span>
                      </button>

                      {/* Salvar nos Favoritos */}
                      <button
                        onClick={() => handleBookmarkPost(currentPost.id)}
                        className="flex flex-col items-center group"
                        aria-label="Salvar nos favoritos"
                      >
                        <div
                          className={`w-12 h-12 rounded-full bg-black/65 border flex items-center justify-center transition ${
                            savedPostIds[currentPost.id]
                              ? 'border-[#D4AF37] bg-[#2E1065]/80'
                              : 'border-white/20 group-hover:border-[#D4AF37]'
                          }`}
                        >
                          <Bookmark
                            className={`w-5 h-5 text-[#F5D061] ${
                              savedPostIds[currentPost.id] ? 'fill-[#F5D061]' : ''
                            }`}
                          />
                        </div>
                        <span className="text-xs font-bold mt-1 drop-shadow">{currentPost.savesCount}</span>
                      </button>

                      {/* Compartilhar */}
                      <button
                        onClick={() => handleSharePost(currentPost)}
                        className="flex flex-col items-center group"
                        aria-label="Compartilhar"
                      >
                        <div className="w-12 h-12 rounded-full bg-black/65 border border-white/20 group-hover:border-[#D4AF37] flex items-center justify-center transition">
                          <Share2 className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xs font-bold mt-1 drop-shadow">{currentPost.sharesCount}</span>
                      </button>
                    </div>

                    {/* Informações Inferiores do Vídeo */}
                    <div className="absolute bottom-4 left-4 right-20 bg-gradient-to-t from-black/95 via-black/70 to-transparent p-3 rounded-2xl">
                      <button
                        onClick={() => currentPost.author?.username && handleOpenPublicProfile(currentPost.author.username)}
                        className="flex items-center gap-2 mb-1.5 text-left group"
                      >
                        <img
                          src={
                            currentPost.author?.avatarUrl ||
                            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
                          }
                          alt={currentPost.author?.displayName}
                          className="w-9 h-9 rounded-full border border-[#D4AF37] object-cover"
                        />
                        <div>
                          <div className="flex items-center gap-1">
                            <span className="font-bold text-sm text-white group-hover:text-[#F5D061] transition">
                              @{currentPost.author?.username}
                            </span>
                            {currentPost.author?.isVerified && (
                              <CheckCircle2 className="w-4 h-4 text-[#D4AF37]" />
                            )}
                          </div>
                          {currentPost.spiritualCenter && (
                            <span className="text-[11px] text-[#F5D061] block">
                              {currentPost.spiritualCenter.name}
                            </span>
                          )}
                        </div>
                      </button>
                      <p className="text-xs text-[#F8F5FF] line-clamp-3 leading-relaxed">
                        {currentPost.caption}
                      </p>
                      {currentPost.visibility === 'PAY_PER_VIEW' && !unlockedPostIds[currentPost.id] && (
                        <button
                          onClick={() => handleUnlockExclusivePost(currentPost.id)}
                          className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg mystra-gold-gradient text-black font-bold text-[11px] hover:brightness-110"
                        >
                          <Lock className="w-3.5 h-3.5" /> Desbloquear Exclusivo • R${' '}
                          {(currentPost.priceCents / 100).toFixed(2)}
                        </button>
                      )}
                      {unlockedPostIds[currentPost.id] && (
                        <span className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-950/90 border border-emerald-500 text-emerald-300 font-bold text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Conteúdo Exclusivo Liberado
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Controles de Navegação Vertical entre Vídeos */}
                  <div className="flex items-center gap-3 mt-4">
                    <button
                      onClick={() =>
                        setActivePostIndex((prev) => (prev > 0 ? prev - 1 : posts.length - 1))
                      }
                      className="px-4 py-2 rounded-xl bg-[#100B18] border border-[#D4AF37]/30 text-xs font-semibold hover:border-[#D4AF37] flex items-center gap-1.5 transition"
                    >
                      <ChevronUp className="w-4 h-4 text-[#D4AF37]" strokeWidth={1.8} /> Vídeo Anterior
                    </button>
                    <span className="text-xs text-[#9E92B5] font-medium">
                      {activePostIndex + 1} / {posts.length}
                    </span>
                    <button
                      onClick={() =>
                        setActivePostIndex((prev) => (prev + 1 < posts.length ? prev + 1 : 0))
                      }
                      className="px-4 py-2 rounded-xl mystra-gold-gradient text-[#06040A] text-xs font-bold hover:brightness-110 flex items-center gap-1.5 transition"
                    >
                      Próximo Vídeo <ChevronDown className="w-4 h-4" strokeWidth={2} />
                    </button>
                  </div>
                </div>

                {/* Coluna Direita do Feed: Comentários, Presentes Rápidos e Lista de Vídeos */}
                <div className="lg:col-span-5 space-y-5">
                  {/* Barra Rápida de Presentes Virtuais no Vídeo */}
                  <div className="bg-[#110D1A] border border-[#D4AF37]/30 rounded-2xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-bold text-[#F5D061] flex items-center gap-2">
                        <Gift className="w-4 h-4" /> Apoiar Criador com Presente Místico
                      </h3>
                      <button
                        onClick={() =>
                          setGiftModalTarget({
                            receiverId: currentPost.author.id,
                            receiverName: currentPost.author.displayName,
                            postId: currentPost.id,
                          })
                        }
                        className="text-xs text-[#D4AF37] underline"
                      >
                        Ver todos ({giftsCatalog.length})
                      </button>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {giftsCatalog.slice(0, 8).map((g) => (
                        <button
                          key={g.id}
                          onClick={() => {
                            setGiftModalTarget({
                              receiverId: currentPost.author.id,
                              receiverName: currentPost.author.displayName,
                              postId: currentPost.id,
                            });
                          }}
                          className="bg-[#1C142B] hover:bg-[#2E1065] border border-[#D4AF37]/25 rounded-xl p-2 flex flex-col items-center transition"
                        >
                          <span className="text-2xl">{g.iconEmoji}</span>
                          <span className="text-[10px] font-semibold text-white truncate w-full text-center mt-1">
                            {g.name}
                          </span>
                          <span className="text-[10px] text-[#F5D061] font-bold">{g.coinCost} coins</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Gaveta de Comentários e Respostas */}
                  <div className="bg-[#110D1A] border border-[#D4AF37]/25 rounded-2xl p-4">
                    <h3 className="text-sm font-bold text-white mb-3">
                      Comentários ({currentPost.comments?.length || 0})
                    </h3>
                    <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                      {currentPost.comments?.map((c: any) => (
                        <div key={c.id} className="bg-[#1C142B] p-3 rounded-xl border border-white/5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#F5D061]">@{c.author?.username}</span>
                            <span className="text-[10px] text-[#A79EB8]">❤️ {c.likesCount}</span>
                          </div>
                          <p className="text-xs text-[#F8F5FF] mt-1">{c.content}</p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 flex gap-2">
                      <input
                        type="text"
                        value={commentInput}
                        onChange={(e) => setCommentInput(e.target.value)}
                        placeholder="Escreva um comentário respeitoso..."
                        className="flex-1 bg-[#1C142B] border border-[#D4AF37]/30 rounded-xl px-3 py-2 text-xs text-white"
                      />
                      <button
                        onClick={() => handleAddComment(currentPost.id)}
                        className="px-4 py-2 rounded-xl bg-[#D4AF37] text-black font-bold text-xs"
                      >
                        Enviar
                      </button>
                    </div>
                  </div>

                  {/* Outros Vídeos Recomendados no Feed */}
                  <div className="bg-[#110D1A] border border-[#D4AF37]/25 rounded-2xl p-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#A79EB8] mb-3">
                      Explorar Mais Vídeos no Feed
                    </h3>
                    <div className="space-y-2">
                      {posts.map((p, idx) => (
                        <button
                          key={p.id}
                          onClick={() => setActivePostIndex(idx)}
                          className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition border ${
                            idx === activePostIndex
                              ? 'bg-[#2E1065]/60 border-[#D4AF37]'
                              : 'bg-[#1C142B]/60 border-transparent hover:border-white/20'
                          }`}
                        >
                          <img
                            src={p.thumbnailUrl}
                            alt={p.caption}
                            className="w-12 h-16 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-[#F5D061] truncate">
                              @{p.author?.username} • {p.traditionTag}
                            </p>
                            <p className="text-xs text-white line-clamp-2 mt-0.5">{p.caption}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : apiStatus === 'online' && posts.length === 0 ? (
              <div className="mystra-card rounded-3xl p-10 text-center max-w-md mx-auto my-12">
                <p className="font-display text-lg text-[#F5D061] font-bold">
                  {feedTab === 'following'
                    ? 'Você ainda não segue ninguém com publicações'
                    : 'Nenhuma publicação encontrada'}
                </p>
                <p className="text-xs text-[#9E92B5] mt-2 mb-5">
                  {feedTab === 'following'
                    ? 'Siga criadores no feed Para Você para acompanhar as novidades aqui.'
                    : 'Limpe os filtros de busca ou publique o primeiro conteúdo.'}
                </p>
                <button
                  onClick={() => {
                    setFeedTab('for_you');
                    setSelectedTradition('Todas');
                    setSearchQuery('');
                    refreshPublicData('Todas', '', 'for_you');
                  }}
                  className="px-5 py-2.5 rounded-xl mystra-gold-gradient text-[#06040A] font-bold text-xs"
                >
                  Voltar para Para Você
                </button>
              </div>
            ) : apiStatus === 'error' ? (
              <div className="mystra-card rounded-3xl p-10 text-center max-w-md mx-auto my-12">
                <p className="font-display text-lg text-[#F5D061] font-bold">Servidor MYSTRA acordando...</p>
                <p className="text-xs text-[#9E92B5] mt-2 mb-5">
                  Não foi possível carregar o feed neste instante. Clique abaixo para tentar novamente.
                </p>
                <button
                  onClick={() => {
                    setApiStatus('connecting');
                    refreshPublicData();
                  }}
                  className="px-5 py-2.5 rounded-xl mystra-gold-gradient text-[#06040A] font-bold text-xs"
                >
                  Tentar Novamente
                </button>
              </div>
            ) : (
              <div className="text-center py-20 text-[#A79EB8]">Carregando feed místico...</div>
            )}
          </div>
        )}

        {/* ===================================================================
            TELA 4: MYSTRA LIVE — TRANSMISSÕES AO VIVO & PRESENTES ANIMADOS (Ref. Imagem 7)
           =================================================================== */}
        {section === 'lives' && (
          <div className="p-4 md:p-6 max-w-6xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl font-bold mystra-gold-text flex items-center gap-2.5">
                  <Radio className="w-6 h-6 text-rose-500 animate-pulse" strokeWidth={1.7} /> MYSTRA LIVE
                </h2>
                <p className="text-xs text-[#A79EB8]">
                  Transmissões ao vivo em andamento com chat em tempo real, convidados e presentes virtuais animados.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                <button
                  onClick={() => {
                    if (!token) return setSection('auth');
                    setStartLiveModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl mystra-gold-gradient text-[#06040A] font-extrabold text-xs flex items-center gap-1.5 shadow-lg hover:brightness-110"
                >
                  <Video className="w-4 h-4" /> Iniciar Minha Live
                </button>
                {lives.map((lv) => (
                  <button
                    key={lv.id}
                    onClick={() => setSelectedLive(lv)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                      selectedLive?.id === lv.id
                        ? 'bg-rose-600 text-white border-rose-400'
                        : 'bg-[#110D1A] text-[#D1C7E0] border-white/15'
                    }`}
                  >
                    AO VIVO: {lv.host?.displayName?.replace(' [DEMO]', '')} ({lv.viewerCountCurrent})
                  </button>
                ))}
              </div>
            </div>

            {selectedLive && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Player da Live */}
                <div className="lg:col-span-7">
                  <div className="relative aspect-[9/14] max-h-[680px] w-full rounded-[32px] overflow-hidden bg-black border-2 border-[#D4AF37]/50 shadow-2xl">
                    {localCameraStream && selectedLive.hostId === currentUser?.id ? (
                      <video
                        ref={(el) => {
                          if (el && el.srcObject !== localCameraStream) {
                            el.srcObject = localCameraStream;
                          }
                        }}
                        className="w-full h-full object-cover"
                        autoPlay
                        muted
                        playsInline
                      />
                    ) : selectedLive.playbackUrl && !failedVideoIds[selectedLive.id] ? (
                      <video
                        key={selectedLive.id}
                        src={selectedLive.playbackUrl}
                        poster={selectedLive.thumbnailUrl}
                        className="w-full h-full object-cover"
                        autoPlay
                        loop
                        muted
                        playsInline
                        onError={() =>
                          setFailedVideoIds((prev) => ({ ...prev, [selectedLive.id]: true }))
                        }
                      />
                    ) : (
                      <img
                        src={selectedLive.thumbnailUrl}
                        alt={selectedLive.title}
                        className="w-full h-full object-cover"
                      />
                    )}

                    {/* Topo da Live */}
                    <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                      <div className="flex items-center gap-2 bg-black/70 backdrop-blur-md px-3 py-1.5 rounded-full border border-[#D4AF37]/40">
                        <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white font-extrabold text-[10px] animate-pulse">
                          AO VIVO
                        </span>
                        <span className="text-xs font-bold text-white flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5 text-[#F5D061]" /> {selectedLive.viewerCountCurrent} assistindo
                        </span>
                      </div>

                      <div className="bg-black/70 backdrop-blur-md px-3 py-1.5 rounded-full border border-[#D4AF37]/40 text-xs font-bold text-[#F5D061]">
                        🏆 {selectedLive.totalGiftsCoins} Moedas na Live
                      </div>
                    </div>

                    {/* Informações do Host e Botão de Enviar Presente na Live */}
                    <div className="absolute bottom-4 inset-x-4 bg-black/80 backdrop-blur-md p-4 rounded-2xl border border-[#D4AF37]/30 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-[#F5D061] font-bold">{selectedLive.tradition}</p>
                        <h3 className="text-sm font-extrabold text-white">{selectedLive.title}</h3>
                        <p className="text-xs text-[#A79EB8]">Host: @{selectedLive.host?.username}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {currentUser &&
                          (selectedLive.hostId === currentUser.id || ['OWNER', 'ADMIN', 'MODERATOR'].includes(currentUser.role)) && (
                            <button
                              onClick={() => handleEndLive(selectedLive.id)}
                              className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1"
                            >
                              <VideoOff className="w-3.5 h-3.5" /> Encerrar
                            </button>
                          )}
                        <button
                          onClick={() =>
                            setGiftModalTarget({
                              receiverId: selectedLive.host.id,
                              receiverName: selectedLive.host.displayName,
                              liveStreamId: selectedLive.id,
                            })
                          }
                          className="px-4 py-3 rounded-2xl bg-gradient-to-r from-[#D4AF37] to-[#F5D061] text-black font-extrabold text-xs flex items-center gap-2 shadow-lg hover:scale-105 transition"
                        >
                          <Gift className="w-4 h-4" /> Enviar Presente
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Chat em Tempo Real da Live + Loja Rápida de Presentes (Tridente de Exu, Bode, Rosa, Dragão...) */}
                <div className="lg:col-span-5 flex flex-col gap-4">
                  <div className="bg-[#110D1A] border border-[#D4AF37]/30 rounded-2xl p-4 flex-1 flex flex-col justify-between min-h-[380px]">
                    <div>
                      <h3 className="text-sm font-bold text-[#F5D061] border-b border-white/10 pb-2 mb-3">
                        💬 Chat em Tempo Real — MYSTRA LIVE
                      </h3>
                      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                        {selectedLive.chatMessages?.map((m: any) => (
                          <div
                            key={m.id}
                            className={`p-2.5 rounded-xl text-xs ${
                              m.isHighlighted
                                ? 'bg-gradient-to-r from-[#2E1065] to-[#1C142B] border border-[#D4AF37] text-[#F5D061] font-semibold'
                                : 'bg-[#1C142B] text-white'
                            }`}
                          >
                            <span className="font-bold text-[#D4AF37] mr-1.5">{m.senderName}:</span>
                            <span>{m.message}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <form onSubmit={handleSendLiveChat} className="mt-4 flex gap-2">
                      <input
                        type="text"
                        value={liveChatInput}
                        onChange={(e) => setLiveChatInput(e.target.value)}
                        placeholder="Digite um comentário na live..."
                        className="flex-1 bg-[#1C142B] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2.5 rounded-xl bg-[#D4AF37] text-black font-bold text-xs flex items-center gap-1"
                      >
                        <Send className="w-3.5 h-3.5" /> Enviar
                      </button>
                    </form>
                  </div>

                  {/* Vitrine Instantânea de Presentes na Live */}
                  <div className="bg-[#110D1A] border border-[#D4AF37]/35 rounded-2xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#F5D061]">
                        🎁 Enviar Presente Instantâneo na Live
                      </span>
                      <span className="text-xs text-[#A79EB8]">
                        Seu Saldo: <strong className="text-[#F5D061]">{walletData?.coinBalance || 0} coins</strong>
                      </span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-60 overflow-y-auto p-1">
                      {giftsCatalog.map((gift) => (
                        <button
                          key={gift.id}
                          onClick={() => {
                            setGiftModalTarget({
                              receiverId: selectedLive.host.id,
                              receiverName: selectedLive.host.displayName,
                              liveStreamId: selectedLive.id,
                            });
                          }}
                          className="bg-[#1C142B] hover:bg-[#2E1065] border border-[#D4AF37]/30 rounded-xl p-2 text-center transition group"
                        >
                          <div className="text-2xl group-hover:scale-125 transition">{gift.iconEmoji}</div>
                          <p className="text-[10px] font-bold text-white truncate mt-1">{gift.name}</p>
                          <p className="text-[10px] text-[#F5D061] font-extrabold">{gift.coinCost} coins</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            TELA 5: COMUNIDADES DE TODAS AS TRADIÇÕES (Ref. Imagem 6)
           =================================================================== */}
        {section === 'communities' && (
          <div className="p-6 max-w-5xl mx-auto">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold mystra-gold-text">Comunidades MYSTRA</h2>
              <p className="text-xs text-[#A79EB8]">
                Espaços plurais de estudo, fé, filosofia e troca de saberes — sem discriminação ou privilégio entre vertentes.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {communities.map((comm) => (
                <div
                  key={comm.id}
                  className="bg-[#110D1A] border border-[#D4AF37]/30 rounded-2xl p-5 flex items-center justify-between gap-4 hover:border-[#D4AF37] transition"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-[#1C142B] border border-[#D4AF37]/40 flex items-center justify-center text-3xl shrink-0">
                      {comm.iconEmoji}
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#F5D061] font-bold">
                        {comm.tradition}
                      </span>
                      <h3 className="text-base font-bold text-white">{comm.name}</h3>
                      <p className="text-xs text-[#A79EB8] mt-0.5 line-clamp-2">{comm.description}</p>
                      <p className="text-[11px] text-[#D4AF37] font-semibold mt-1">
                        👥 {comm.membersCount.toLocaleString('pt-BR')} membros
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={async () => {
                      if (!token) return setSection('auth');
                      const res = await fetch(`${API_URL}/communities/${comm.id}/join`, {
                        method: 'POST',
                        headers: { Authorization: `Bearer ${token}` },
                      });
                      if (res.ok) {
                        notify(`Você entrou em ${comm.name}!`);
                        refreshPublicData();
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-[#D4AF37] text-black font-extrabold text-xs shrink-0 hover:brightness-110"
                  >
                    Entrar
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===================================================================
            TELA 6: PÁGINAS DE TEMPLOS, TERREIROS, COVENS E ORDENS (Ref. Imagem 5)
           =================================================================== */}
        {section === 'temples' && (
          <div className="p-6 max-w-5xl mx-auto">
            <div className="flex flex-wrap gap-2 mb-6">
              {spiritualCenters.map((center) => (
                <button
                  key={center.id}
                  onClick={() => setSelectedCenter(center)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                    selectedCenter?.id === center.id
                      ? 'bg-[#D4AF37] text-black border-[#D4AF37]'
                      : 'bg-[#110D1A] text-white border-[#D4AF37]/30'
                  }`}
                >
                  🏛️ {center.name.replace(' [DEMO]', '')}
                </button>
              ))}
            </div>

            {selectedCenter && (
              <div className="bg-[#110D1A] border border-[#D4AF37]/40 rounded-3xl overflow-hidden shadow-2xl">
                <div className="h-56 w-full relative">
                  <img
                    src={selectedCenter.bannerUrl}
                    alt={selectedCenter.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#110D1A] via-black/40 to-transparent" />
                  <div className="absolute bottom-4 left-6 flex items-end gap-4">
                    <img
                      src={selectedCenter.avatarUrl}
                      alt={selectedCenter.name}
                      className="w-20 h-20 rounded-2xl border-2 border-[#D4AF37] object-cover shadow-xl"
                    />
                    <div>
                      <span className="text-xs font-bold text-[#F5D061] uppercase tracking-wider">
                        {selectedCenter.type} • {selectedCenter.tradition}
                      </span>
                      <h2 className="text-2xl font-black text-white flex items-center gap-2">
                        {selectedCenter.name}
                        {selectedCenter.isVerified && <CheckCircle2 className="w-5 h-5 text-[#D4AF37]" />}
                      </h2>
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  <div className="grid grid-cols-3 gap-4 max-w-md mb-6 bg-[#1C142B] p-4 rounded-2xl border border-[#D4AF37]/20 text-center">
                    <div>
                      <p className="text-lg font-black text-[#F5D061]">
                        {selectedCenter.followersCount.toLocaleString('pt-BR')}
                      </p>
                      <p className="text-xs text-[#A79EB8]">Seguidores</p>
                    </div>
                    <div>
                      <p className="text-lg font-black text-white">{selectedCenter.videosCount}</p>
                      <p className="text-xs text-[#A79EB8]">Vídeos</p>
                    </div>
                    <div>
                      <p className="text-lg font-black text-white">{selectedCenter.eventsCount}</p>
                      <p className="text-xs text-[#A79EB8]">Eventos & Giras</p>
                    </div>
                  </div>

                  <p className="text-sm text-[#D1C7E0] leading-relaxed mb-4">{selectedCenter.description}</p>

                  <div className="flex flex-wrap gap-4 text-xs text-[#A79EB8] border-t border-white/10 pt-4">
                    <span className="flex items-center gap-1.5 text-[#F5D061]">
                      <MapPin className="w-4 h-4" /> {selectedCenter.address} ({selectedCenter.city} -{' '}
                      {selectedCenter.state})
                    </span>
                    <span>📞 Contato: {selectedCenter.phone}</span>
                    <span>📅 Fundado em: {selectedCenter.foundedYear}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            TELA 7: EVENTOS, GIRAS, RITUAIS, PALESTRAS E INGRESSOS (Ref. Imagem 8)
           =================================================================== */}
        {section === 'events' && (
          <div className="p-6 max-w-5xl mx-auto">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold mystra-gold-text">Eventos, Giras, Sabás &amp; Cursos</h2>
              <p className="text-xs text-[#A79EB8]">
                Participe de celebrações presenciais ou encontros online com emissão de ingresso digital na MYSTRA.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="bg-[#110D1A] border border-[#D4AF37]/30 rounded-2xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <img src={ev.bannerUrl} alt={ev.title} className="w-full h-44 object-cover" />
                    <div className="p-5">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#2E1065] text-[#F5D061] font-bold">
                          {ev.category} • {ev.tradition}
                        </span>
                        <span className="font-bold text-emerald-400">
                          {ev.ticketPriceCents === 0
                            ? 'Gratuito'
                            : `R$ ${(ev.ticketPriceCents / 100).toFixed(2)}`}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-white">{ev.title}</h3>
                      <p className="text-xs text-[#A79EB8] mt-1">{ev.description}</p>
                      <div className="mt-3 text-xs text-[#D1C7E0] space-y-1">
                        <p>📍 {ev.locationName} ({ev.city} - {ev.state})</p>
                        <p>🎟️ {ev.ticketsSold} / {ev.capacity} vagas preenchidas</p>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 pt-0">
                    <button
                      onClick={async () => {
                        if (!token) return setSection('auth');
                        const res = await fetch(`${API_URL}/events/${ev.id}/ticket`, {
                          method: 'POST',
                          headers: { Authorization: `Bearer ${token}` },
                        });
                        const data = await res.json();
                        if (res.ok) {
                          notify(
                            'Ingresso Digital Emitido!',
                            `Código QR: ${data.ticket.qrCodeToken}`
                          );
                          refreshAllData();
                        }
                      }}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F5D061] text-black font-extrabold text-xs"
                    >
                      {ev.ticketPriceCents === 0 ? 'Confirmar Presença Gratuita' : 'Comprar Ingresso Digital'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===================================================================
            TELA 8: MARKETPLACE, LIVROS, BARALHOS, BÚZIOS, CURSOS & CONSULTAS (Seções 8 e 10)
           =================================================================== */}
        {section === 'marketplace' && (
          <div className="p-6 max-w-6xl mx-auto">
            {!currentUser ? (
              <div className="mystra-card border-[#D4AF37]/45 rounded-3xl p-10 text-center max-w-xl mx-auto my-8">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-[#1A1228] border border-[#D4AF37]/60 flex items-center justify-center mb-4">
                  <Lock className="w-7 h-7 text-[#F5D061]" />
                </div>
                <h2 className="font-display text-2xl font-bold mystra-gold-text">
                  Marketplace &amp; Oráculos Exclusivo para Cadastrados
                </h2>
                <p className="text-xs text-[#D1C7E0] mt-2 leading-relaxed">
                  O Marketplace MYSTRA é aberto a todos os membros cadastrados — qualquer conta pode comprar produtos, agendar consultas e também anunciar seus próprios itens para vender!
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
                  <button
                    onClick={() => setSection('auth')}
                    className="px-6 py-3 rounded-xl mystra-gold-gradient text-[#06040A] font-extrabold text-xs"
                  >
                    Entrar ou Criar Conta Grátis
                  </button>
                  <button
                    onClick={handleGoogleLogin}
                    disabled={googleLoading}
                    className="px-6 py-3 rounded-xl bg-[#160F24] border border-[#D4AF37]/40 text-white font-bold text-xs flex items-center justify-center gap-2"
                  >
                    <GoogleLogoSvg className="w-4 h-4" />
                    <span>{googleLoading ? 'Conectando...' : 'Continuar com Google'}</span>
                  </button>
                </div>
              </div>
            ) : (
            <>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl font-bold mystra-gold-text">Marketplace &amp; Oráculos</h2>
                <p className="text-xs text-[#A79EB8]">
                  Aberto a todos os membros cadastrados: compre, venda seus produtos ou anuncie consultas com comissão automática MYSTRA.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                <button
                  onClick={() => setMarketSubTab('products')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition ${
                    marketSubTab === 'products'
                      ? 'mystra-gold-gradient text-[#06040A] border-[#D4AF37]'
                      : 'bg-[#100B18] text-white border-white/15'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.7} /> Produtos, Livros &amp; Cursos ({products.length})
                </button>
                <button
                  onClick={() => setMarketSubTab('consultations')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition ${
                    marketSubTab === 'consultations'
                      ? 'mystra-gold-gradient text-[#06040A] border-[#D4AF37]'
                      : 'bg-[#100B18] text-white border-white/15'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" strokeWidth={1.7} /> Consultas, Tarot &amp; Búzios ({services.length})
                </button>
                {currentUser && (
                  <button
                    onClick={() => setMarketSubTab('my_orders')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition ${
                      marketSubTab === 'my_orders'
                        ? 'mystra-gold-gradient text-[#06040A] border-[#D4AF37]'
                        : 'bg-[#100B18] text-white border-white/15'
                    }`}
                  >
                    <Package className="w-3.5 h-3.5" strokeWidth={1.7} /> Meus Pedidos ({myOrders.length + myBookings.length})
                  </button>
                )}
                <button
                  onClick={() => {
                    if (!token) return setSection('auth');
                    setSellModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#2E1065] hover:bg-[#3B1580] border border-[#D4AF37]/60 text-[#F5D061] font-bold text-xs flex items-center gap-1.5 transition"
                >
                  <PlusCircle className="w-3.5 h-3.5" /> Anunciar Produto / Consulta
                </button>
              </div>
            </div>

            {marketSubTab === 'products' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {products.map((prod) => (
                  <div
                    key={prod.id}
                    className="bg-[#110D1A] border border-[#D4AF37]/30 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#D4AF37] transition"
                  >
                    <div>
                      <img src={prod.imageUrl} alt={prod.title} className="w-full h-48 object-cover" />
                      <div className="p-4">
                        <div className="flex items-center justify-between text-[11px] text-[#F5D061] font-bold mb-1">
                          <span>{prod.category}</span>
                          <span>⭐ {prod.ratingAverage} ({prod.salesCount} vendas)</span>
                        </div>
                        <h3 className="text-sm font-extrabold text-white line-clamp-2">{prod.title}</h3>
                        <p className="text-xs text-[#A79EB8] mt-1.5 line-clamp-3">{prod.description}</p>
                        <p className="text-[11px] text-[#D1C7E0] mt-2">
                          Vendedor: <strong>@{prod.seller?.username}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="p-4 pt-0 flex items-center justify-between border-t border-white/5 mt-2">
                      <div>
                        <span className="text-[10px] text-[#A79EB8] block">Valor</span>
                        <span className="text-lg font-black text-[#F5D061]">
                          R$ {(prod.priceCents / 100).toFixed(2)}
                        </span>
                      </div>
                      <button
                        onClick={() => handleBuyMarketplaceProduct(prod)}
                        className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F5D061] text-black font-extrabold text-xs hover:brightness-110"
                      >
                        Comprar Agora
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {marketSubTab === 'consultations' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {services.map((srv) => (
                  <div
                    key={srv.id}
                    className="bg-[#110D1A] border border-[#D4AF37]/40 rounded-2xl p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-3 mb-3">
                        <img
                          src={srv.host?.avatarUrl}
                          alt={srv.host?.displayName}
                          className="w-12 h-12 rounded-full border border-[#D4AF37] object-cover"
                        />
                        <div>
                          <span className="text-[10px] uppercase text-[#F5D061] font-bold">{srv.category}</span>
                          <h4 className="text-sm font-bold text-white">{srv.host?.displayName}</h4>
                        </div>
                      </div>
                      <h3 className="text-base font-extrabold text-[#F5D061]">{srv.title}</h3>
                      <p className="text-xs text-[#D1C7E0] mt-2 leading-relaxed">{srv.description}</p>
                      <p className="text-xs text-[#A79EB8] mt-3">Duração: {srv.durationMinutes} minutos (Vídeo Ao Vivo)</p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
                      <span className="text-lg font-black text-white">
                        R$ {(srv.priceCents / 100).toFixed(2)}
                      </span>
                      <button
                        onClick={() => handleBookConsultation(srv)}
                        className="px-4 py-2.5 rounded-xl mystra-gold-gradient text-black font-extrabold text-xs"
                      >
                        Agendar Sessão
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {marketSubTab === 'my_orders' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="mystra-card rounded-2xl p-5">
                  <h3 className="font-display text-base font-bold text-[#F5D061] mb-3">
                    Pedidos de Produtos &amp; Cursos ({myOrders.length})
                  </h3>
                  <div className="space-y-2.5">
                    {myOrders.length === 0 ? (
                      <p className="text-xs text-[#9E92B5]">Nenhum pedido registrado ainda.</p>
                    ) : (
                      myOrders.map((ord: any) => (
                        <div key={ord.id} className="bg-[#1A1228] p-3.5 rounded-xl border border-white/10 text-xs">
                          <div className="flex justify-between font-bold text-white">
                            <span>{ord.product?.title}</span>
                            <span className="text-[#F5D061]">R$ {(ord.totalPriceCents / 100).toFixed(2)}</span>
                          </div>
                          <p className="text-[#9E92B5] mt-1">
                            Status: <strong className="text-emerald-400">{ord.deliveryStatus}</strong> • Rastreio/Acesso:{' '}
                            <span className="font-mono text-white">{ord.trackingCode}</span>
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="mystra-card rounded-2xl p-5">
                  <h3 className="font-display text-base font-bold text-[#F5D061] mb-3">
                    Consultas Agendadas ({myBookings.length})
                  </h3>
                  <div className="space-y-2.5">
                    {myBookings.length === 0 ? (
                      <p className="text-xs text-[#9E92B5]">Nenhuma consulta agendada.</p>
                    ) : (
                      myBookings.map((b: any) => (
                        <div key={b.id} className="bg-[#1A1228] p-3.5 rounded-xl border border-white/10 text-xs">
                          <div className="flex justify-between font-bold text-white">
                            <span>{b.service?.title}</span>
                            <span className="text-emerald-400">R$ {(b.priceCents / 100).toFixed(2)}</span>
                          </div>
                          <p className="text-[#9E92B5] mt-1">
                            Oraculista: @{b.host?.username} • Status: {b.status}
                          </p>
                          {b.meetingRoomUrl && (
                            <p className="text-[11px] text-[#F5D061] mt-1 truncate">
                              Sala Virtual: {b.meetingRoomUrl}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
            </>
            )}
          </div>
        )}

        {/* ===================================================================
            TELA 9: CRIAR PUBLICAÇÃO REAL ESTILO TIKTOK (UPLOAD DE VÍDEO & FOTO)
           =================================================================== */}
        {section === 'publish' && (
          <div className="p-4 md:p-6 max-w-4xl mx-auto">
            <div className="mystra-card border-[#D4AF37]/40 rounded-3xl p-6 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="font-display text-2xl font-bold mystra-gold-text">
                    Criar Publicação — MYSTRA
                  </h2>
                  <p className="text-xs text-[#9E92B5] mt-0.5">
                    Envie vídeos curtos (MP4/MOV até 16 MB) ou fotos da galeria do celular ou PC — igual ao TikTok.
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPubMediaType('VIDEO')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition ${
                      pubMediaType === 'VIDEO'
                        ? 'mystra-gold-gradient text-[#06040A] border-[#D4AF37]'
                        : 'bg-[#160F24] text-[#C6BCD8] border-white/15'
                    }`}
                  >
                    <Video className="w-4 h-4" /> Vídeo
                  </button>
                  <button
                    type="button"
                    onClick={() => setPubMediaType('IMAGE')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition ${
                      pubMediaType === 'IMAGE'
                        ? 'mystra-gold-gradient text-[#06040A] border-[#D4AF37]'
                        : 'bg-[#160F24] text-[#C6BCD8] border-white/15'
                    }`}
                  >
                    <ImageIcon className="w-4 h-4" /> Foto
                  </button>
                </div>
              </div>

              <form onSubmit={handlePublishPost} className="grid grid-cols-1 md:grid-cols-12 gap-6">
                {/* Coluna Esquerda: Câmera ao Vivo estilo TikTok + Seletor de Galeria + Preview 9:16 */}
                <div className="md:col-span-5 flex flex-col items-center">
                  {cameraOpen ? (
                    <div className="w-full max-w-[280px] aspect-[9/16] rounded-[28px] border-2 border-[#D4AF37] bg-black overflow-hidden relative flex flex-col justify-between">
                      <video
                        ref={cameraVideoRef}
                        autoPlay
                        muted
                        playsInline
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-3 inset-x-3 flex items-center justify-between">
                        {isRecording ? (
                          <span className="px-3 py-1 rounded-full bg-rose-600 text-white text-[11px] font-extrabold flex items-center gap-1.5 animate-pulse">
                            <span className="w-2 h-2 rounded-full bg-white" /> REC 00:{String(recordingSeconds).padStart(2, '0')}
                          </span>
                        ) : (
                          <span className="px-3 py-1 rounded-full bg-black/70 text-[#F5D061] text-[11px] font-bold border border-[#D4AF37]/40">
                            Câmera Ativa
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={stopCameraStream}
                          className="p-1.5 rounded-full bg-black/70 text-white hover:bg-rose-600"
                          title="Fechar câmera"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="absolute bottom-4 inset-x-4 flex justify-center gap-2">
                        {pubMediaType === 'VIDEO' ? (
                          isRecording ? (
                            <button
                              type="button"
                              onClick={handleStopRecording}
                              className="px-4 py-2.5 rounded-full bg-rose-600 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-xl"
                            >
                              <Square className="w-3.5 h-3.5 fill-white" /> Parar e Usar Vídeo
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={handleStartRecording}
                              className="px-4 py-2.5 rounded-full mystra-gold-gradient text-[#06040A] font-extrabold text-xs flex items-center gap-1.5 shadow-xl"
                            >
                              <Camera className="w-4 h-4" /> Iniciar Gravação
                            </button>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={handleCapturePhoto}
                            className="px-4 py-2.5 rounded-full mystra-gold-gradient text-[#06040A] font-extrabold text-xs flex items-center gap-1.5 shadow-xl"
                          >
                            <Camera className="w-4 h-4" /> Tirar Foto Agora
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <label className="w-full max-w-[280px] aspect-[9/16] rounded-[28px] border-2 border-dashed border-[#D4AF37]/50 bg-[#0A0612] hover:border-[#D4AF37] overflow-hidden flex flex-col items-center justify-center cursor-pointer relative group transition">
                      <input
                        type="file"
                        accept={pubMediaType === 'VIDEO' ? 'video/*,image/*' : 'image/*,video/*'}
                        onChange={handleSelectMediaFile}
                        className="hidden"
                      />
                      {pubPreviewUrl ? (
                        <>
                          {pubMediaType === 'VIDEO' ? (
                            <video
                              src={pubPreviewUrl}
                              className="w-full h-full object-cover"
                              autoPlay
                              loop
                              muted
                              playsInline
                            />
                          ) : (
                            <img src={pubPreviewUrl} alt="Preview" className="w-full h-full object-cover" />
                          )}
                          <div className="absolute inset-x-3 bottom-3 bg-black/75 backdrop-blur-md text-[#F5D061] text-[11px] font-bold py-2 px-3 rounded-xl text-center border border-[#D4AF37]/40">
                            Toque para trocar {pubMediaType === 'VIDEO' ? 'o vídeo' : 'a foto'} da galeria
                          </div>
                        </>
                      ) : (
                        <div className="p-6 text-center">
                          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#1A1228] border border-[#D4AF37]/50 flex items-center justify-center mb-4 group-hover:scale-105 transition">
                            <Upload className="w-7 h-7 text-[#D4AF37]" strokeWidth={1.6} />
                          </div>
                          <p className="text-sm font-bold text-[#F5D061]">
                            Escolher da Galeria
                          </p>
                          <p className="text-[11px] text-[#9E92B5] mt-2 leading-relaxed">
                            Pegue vídeo ou foto da galeria do celular / PC.
                            <br />
                            Vídeos MP4/MOV/WEBM até 16 MB • Fotos JPG/PNG
                          </p>
                        </div>
                      )}
                    </label>
                  )}

                  <div className="w-full max-w-[280px] grid grid-cols-2 gap-2 mt-3">
                    <button
                      type="button"
                      onClick={handleOpenCamera}
                      className="py-2.5 px-3 rounded-xl bg-[#2E1065] hover:bg-[#3D1685] border border-[#D4AF37]/60 text-[#F5D061] font-bold text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      <Camera className="w-4 h-4" />
                      {pubMediaType === 'VIDEO' ? 'Abrir Câmera' : 'Tirar Foto'}
                    </button>
                    <label className="py-2.5 px-3 rounded-xl bg-[#160F24] hover:bg-[#231738] border border-white/20 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition">
                      <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                      Galeria
                      <input
                        type="file"
                        accept={pubMediaType === 'VIDEO' ? 'video/*,image/*' : 'image/*,video/*'}
                        onChange={handleSelectMediaFile}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {pubFile && (
                    <p className="text-[11px] text-emerald-400 mt-2 text-center truncate max-w-[260px]">
                      Arquivo pronto: {pubFile.name} ({(pubFile.size / (1024 * 1024)).toFixed(2)} MB)
                    </p>
                  )}
                </div>

                {/* Coluna Direita: Legenda, Tradição, Visibilidade e Botão Postar */}
                <div className="md:col-span-7 space-y-4">
                  <div>
                    <label className="text-xs text-[#A79EB8] block mb-1">Legenda e #Hashtags</label>
                    <textarea
                      rows={4}
                      value={pubCaption}
                      onChange={(e) => setPubCaption(e.target.value)}
                      placeholder="Compartilhe seu ensinamento, ponto cantado, tiragem de cartas ou reflexão espiritual..."
                      className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-[#A79EB8] block mb-1">Vertente / Tradição</label>
                      <select
                        value={pubTradition}
                        onChange={(e) => setPubTradition(e.target.value)}
                        className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3 py-2.5 text-sm text-white"
                      >
                        <option value="Umbanda & Candomblé">Umbanda &amp; Candomblé</option>
                        <option value="Quimbanda & Luciferianismo">Quimbanda &amp; Luciferianismo</option>
                        <option value="Bruxaria & Wicca">Bruxaria &amp; Wicca</option>
                        <option value="Ocultismo & Alta Magia">Ocultismo &amp; Alta Magia</option>
                        <option value="Cartomancia & Oráculos">Cartomancia &amp; Oráculos</option>
                        <option value="Universal">Universal / Espiritualismo</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-[#A79EB8] block mb-1">Localização</label>
                      <input
                        type="text"
                        value={pubLocation}
                        onChange={(e) => setPubLocation(e.target.value)}
                        className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3 py-2.5 text-sm text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-[#A79EB8] block mb-1">Quem pode ver?</label>
                      <select
                        value={pubVisibility}
                        onChange={(e) => setPubVisibility(e.target.value)}
                        className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3 py-2.5 text-sm text-white"
                      >
                        <option value="PUBLIC">Público (Feed Geral)</option>
                        <option value="SUBSCRIBERS_ONLY">Apenas Assinantes do Clube</option>
                        <option value="PAY_PER_VIEW">Conteúdo Exclusivo Pago (Pay-Per-View)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-[#A79EB8] block mb-1">
                        Preço Avulso (R$ — 0 para Gratuito)
                      </label>
                      <input
                        type="number"
                        step="0.50"
                        min="0"
                        value={pubPriceReais}
                        onChange={(e) => setPubPriceReais(e.target.value)}
                        className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3 py-2.5 text-sm text-white"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={uploadingMedia}
                    className="w-full py-3.5 rounded-xl mystra-gold-gradient text-[#06040A] font-extrabold text-sm shadow-lg hover:brightness-110 transition disabled:opacity-60"
                  >
                    {uploadingMedia
                      ? 'Enviando mídia para a MYSTRA...'
                      : pubMediaType === 'VIDEO'
                      ? 'Publicar Vídeo no Feed MYSTRA'
                      : 'Publicar Foto no Feed MYSTRA'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ===================================================================
            TELA 10: CARTEIRA DO CRIADOR, MOEDAS, EXTRATO E SAQUE PIX (Seção 9)
           =================================================================== */}
        {section === 'wallet' && (
          <div className="p-6 max-w-6xl mx-auto space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold mystra-gold-text">
                Carteira Digital MYSTRA &amp; Recebíveis
              </h2>
              <p className="text-xs text-[#A79EB8]">
                Controle transparente de Mystra Coins, Saldo Pendente (Garantia), Saldo Disponível e Saques via Pix.
              </p>
            </div>

            {/* Cards de Saldo */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-[#110D1A] border border-[#D4AF37]/40 rounded-2xl p-5">
                <p className="text-xs text-[#A79EB8] uppercase">Saldo de Moedas (Presentes)</p>
                <p className="text-2xl font-black text-[#F5D061] mt-1">
                  coins {walletData?.coinBalance || 0} Coins
                </p>
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => handleBuyCoins(500)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#D4AF37] text-black font-bold text-xs"
                  >
                    +500 coins (R$ 50)
                  </button>
                  <button
                    onClick={() => handleBuyCoins(1500)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#1C142B] border border-[#D4AF37] text-[#F5D061] font-bold text-xs"
                  >
                    +1.500 coins
                  </button>
                </div>
              </div>

              <div className="bg-[#110D1A] border border-emerald-500/40 rounded-2xl p-5">
                <p className="text-xs text-[#A79EB8] uppercase">Saldo Disponível p/ Saque Pix</p>
                <p className="text-2xl font-black text-emerald-400 mt-1">
                  R$ {((walletData?.availableBalanceCents || 0) / 100).toFixed(2)}
                </p>
                <p className="text-[11px] text-[#A79EB8] mt-2">
                  Líquido já descontada a comissão da MYSTRA.
                </p>
              </div>

              <div className="bg-[#110D1A] border border-amber-500/40 rounded-2xl p-5">
                <p className="text-xs text-[#A79EB8] uppercase">Saldo Pendente (Prazo Segurança)</p>
                <p className="text-2xl font-black text-amber-400 mt-1">
                  R$ {((walletData?.pendingBalanceCents || 0) / 100).toFixed(2)}
                </p>
                <p className="text-[11px] text-[#A79EB8] mt-2">
                  Em custódia preventiva contra estorno/chargeback.
                </p>
              </div>

              <div className="bg-[#110D1A] border border-[#D4AF37]/25 rounded-2xl p-5">
                <p className="text-xs text-[#A79EB8] uppercase">Total Acumulado Ganho</p>
                <p className="text-2xl font-black text-white mt-1">
                  R$ {((walletData?.totalEarnedCents || 0) / 100).toFixed(2)}
                </p>
                <p className="text-[11px] text-[#A79EB8] mt-2">
                  Já sacado via Pix: R$ {((walletData?.totalWithdrawnCents || 0) / 100).toFixed(2)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Solicitar Saque via Pix */}
              <div className="lg:col-span-5 bg-[#110D1A] border border-[#D4AF37]/35 rounded-2xl p-5">
                <h3 className="text-base font-bold text-[#F5D061] mb-3">
                  ⚡ Solicitar Repasse / Saque via Pix
                </h3>
                <form onSubmit={handleRequestPixPayout} className="space-y-3">
                  <div>
                    <label className="text-xs text-[#A79EB8] block mb-1">Valor do Saque (R$ — Mín. R$ 20,00)</label>
                    <input
                      type="number"
                      step="1"
                      min="20"
                      value={payoutAmountReais}
                      onChange={(e) => setPayoutAmountReais(e.target.value)}
                      className="w-full bg-[#1C142B] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-sm text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#A79EB8] block mb-1">Chave Pix de Mesma Titularidade (KYC)</label>
                    <input
                      type="text"
                      value={payoutPixKey}
                      onChange={(e) => setPayoutPixKey(e.target.value)}
                      placeholder="CPF, CNPJ, E-mail ou Telefone"
                      className="w-full bg-[#1C142B] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-sm text-white"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F5D061] text-black font-extrabold text-xs"
                  >
                    Solicitar Transferência Pix
                  </button>
                </form>
              </div>

              {/* Extrato Detalhado (Ledger) */}
              <div className="lg:col-span-7 bg-[#110D1A] border border-[#D4AF37]/30 rounded-2xl p-5">
                <h3 className="text-base font-bold text-white mb-3">
                  📜 Extrato de Transações e Divisão de Comissões
                </h3>
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {walletTransactions.map((tx: any) => (
                    <div
                      key={tx.id}
                      className="bg-[#1C142B] border border-white/10 rounded-xl p-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#2E1065] text-[#F5D061]">
                          {tx.modality} • {tx.status}
                        </span>
                        <p className="text-xs font-bold text-white mt-1">{tx.description}</p>
                        <p className="text-[11px] text-[#A79EB8]">
                          Bruto: R$ {(tx.grossAmountCents / 100).toFixed(2)} | Comissão MYSTRA (
                          {(tx.appliedPercentageBps / 100).toFixed(1)}%): R${' '}
                          {(tx.platformCommissionCents / 100).toFixed(2)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-extrabold text-emerald-400">
                          Líquido: R$ {(tx.creatorNetAmountCents / 100).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            TELA 11: MENSAGENS PRIVADAS E NOTIFICAÇÕES (Ref. Imagens 9 e 15)
           =================================================================== */}
        {section === 'messages' && (
          <div className="p-6 max-w-4xl mx-auto">
            <div className="bg-[#110D1A] border border-[#D4AF37]/35 rounded-3xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-xl font-black text-[#F5D061]">Mensagens Privadas</h2>
                  <p className="text-xs text-[#A79EB8]">
                    Escolha um membro ou criador da comunidade para conversar em tempo real.
                  </p>
                </div>
                <select
                  value={selectedMessageUserId}
                  onChange={(e) => setSelectedMessageUserId(e.target.value)}
                  className="bg-[#1C142B] border border-[#D4AF37]/40 rounded-xl px-3.5 py-2.5 text-xs text-white max-w-xs"
                >
                  {directoryUsers.length === 0 && <option value="">Nenhum contato disponível</option>}
                  {directoryUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.displayName} (@{u.username}) • {u.tradition || 'Universal'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-3 mb-5 max-h-96 overflow-y-auto">
                {messages.length === 0 ? (
                  <p className="text-xs text-[#A79EB8] py-8 text-center">
                    Nenhuma mensagem ainda. Selecione um contato acima e envie a primeira mensagem!
                  </p>
                ) : (
                  messages.map((m) => {
                    const isMine = m.senderId === currentUser?.id || m.sender?.id === currentUser?.id;
                    return (
                      <div key={m.id} className="bg-[#1C142B] border border-white/10 rounded-2xl p-4 flex items-start gap-3">
                        <img
                          src={
                            m.sender?.avatarUrl ||
                            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'
                          }
                          alt={m.sender?.displayName}
                          className="w-10 h-10 rounded-full object-cover border border-[#D4AF37]"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#F5D061]">
                              {isMine ? 'Você' : `${m.sender?.displayName} (@${m.sender?.username})`} →{' '}
                              {m.receiver?.displayName || 'Contato'}
                            </span>
                            <span className="text-[10px] text-[#A79EB8]">Mensagem Direta</span>
                          </div>
                          <p className="text-sm text-white mt-1">{m.content}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!token) {
                    setSection('auth');
                    return;
                  }
                  if (!selectedMessageUserId) {
                    notify('Escolha um destinatário', 'Selecione um contato na lista acima.', 'error');
                    return;
                  }
                  if (!newMessageText.trim()) return;
                  const res = await fetch(`${API_URL}/messages`, {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                      receiverId: selectedMessageUserId,
                      content: newMessageText,
                    }),
                  });
                  const data = await safeJson(res);
                  if (res.ok) {
                    setNewMessageText('');
                    notify('Mensagem privada enviada!');
                    refreshAllData();
                  } else {
                    notify('Não foi possível enviar', data.error || 'Erro ao enviar mensagem.', 'error');
                  }
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={newMessageText}
                  onChange={(e) => setNewMessageText(e.target.value)}
                  placeholder="Escreva uma mensagem direta..."
                  className="flex-1 bg-[#1C142B] border border-[#D4AF37]/30 rounded-xl px-4 py-3 text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-5 py-3 rounded-xl bg-[#D4AF37] text-black font-extrabold text-xs"
                >
                  Enviar
                </button>
              </form>
            </div>
          </div>
        )}

        {section === 'notifications' && (
          <div className="p-6 max-w-4xl mx-auto">
            <div className="bg-[#110D1A] border border-[#D4AF37]/35 rounded-3xl p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="text-xl font-black text-[#F5D061]">Central de Notificações</h2>
                {notifications.some((n) => !n.isRead) && (
                  <button
                    onClick={async () => {
                      if (!token) return;
                      const res = await fetch(`${API_URL}/notifications/read-all`, {
                        method: 'PATCH',
                        headers: { Authorization: `Bearer ${token}` },
                      });
                      if (res.ok) {
                        notify('Notificações marcadas como lidas');
                        refreshAllData();
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#2E1065] border border-[#D4AF37]/40 text-[#F5D061] text-xs font-bold"
                  >
                    Marcar todas como lidas
                  </button>
                )}
              </div>
              <div className="space-y-3">
                {notifications.length === 0 ? (
                  <p className="text-xs text-[#A79EB8] py-8 text-center">
                    Nenhuma notificação registrada no momento.
                  </p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`bg-[#1C142B] border rounded-2xl p-4 flex items-center justify-between ${
                        n.isRead ? 'border-white/10 opacity-75' : 'border-[#D4AF37]/45'
                      }`}
                    >
                      <div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#2E1065] text-[#F5D061]">
                          {n.type} {!n.isRead && '• Nova'}
                        </span>
                        <h4 className="text-sm font-bold text-white mt-1">{n.title}</h4>
                        <p className="text-xs text-[#D1C7E0]">{n.body}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            TELA 12: PERFIL DO CRIADOR, KYC PIX & CLUBES DE ASSINATURA REAIS
           =================================================================== */}
        {section === 'profile' && currentUser && (
          <div className="p-6 max-w-5xl mx-auto space-y-6">
            <div className="mystra-card border-[#D4AF37]/40 rounded-3xl p-6 flex flex-col md:flex-row items-center gap-6">
              <img
                src={
                  currentUser.avatarUrl ||
                  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200'
                }
                alt={currentUser.displayName}
                className="w-24 h-24 rounded-full border-2 border-[#D4AF37] object-cover"
              />
              <div className="flex-1 text-center md:text-left">
                <div className="flex items-center justify-center md:justify-start gap-2">
                  <h2 className="font-display text-2xl font-bold text-white">{currentUser.displayName}</h2>
                  {currentUser.isVerified && <CheckCircle2 className="w-5 h-5 text-[#D4AF37]" />}
                </div>
                <p className="text-sm text-[#F5D061] font-semibold">
                  @{currentUser.username} • {currentUser.tradition}
                </p>
                <p className="text-xs text-[#D1C7E0] mt-2 max-w-xl">{currentUser.bio || 'Sem biografia cadastrada.'}</p>
                <div className="flex flex-wrap gap-3 mt-3 justify-center md:justify-start text-xs text-[#9E92B5]">
                  <span>Papel: <strong className="text-[#F5D061]">{currentUser.role}</strong></span>
                  <span>KYC Monetização: <strong className="text-emerald-400">{currentUser.kycStatus}</strong></span>
                </div>
              </div>
            </div>

            {/* Formulário de Edição de Perfil, Ativação Gratuita de Criador & KYC Pix */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={handleUpdateProfile} className="mystra-card rounded-3xl p-6 space-y-3">
                <h3 className="font-display text-lg font-bold text-[#F5D061]">
                  Editar Perfil &amp; Ativar Monetização (KYC / Pix)
                </h3>
                <p className="text-xs text-[#9E92B5]">
                  Conta de criador é gratuita para começar. Cadastre seu CPF/CNPJ e Chave Pix para liberar saques.
                </p>
                <input
                  type="text"
                  value={editProfileName}
                  onChange={(e) => setEditProfileName(e.target.value)}
                  placeholder="Nome de exibição"
                  className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  type="text"
                  value={editProfileTradition}
                  onChange={(e) => setEditProfileTradition(e.target.value)}
                  placeholder="Tradição / Vertente espiritual"
                  className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <textarea
                  rows={2}
                  value={editProfileBio}
                  onChange={(e) => setEditProfileBio(e.target.value)}
                  placeholder="Sua biografia espiritual..."
                  className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={editProfileDoc}
                    onChange={(e) => setEditProfileDoc(e.target.value)}
                    placeholder="CPF ou CNPJ (KYC)"
                    className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={editProfilePix}
                    onChange={(e) => setEditProfilePix(e.target.value)}
                    placeholder="Chave Pix titular"
                    className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl mystra-gold-gradient text-black font-extrabold text-xs"
                >
                  Salvar Perfil e Chave Pix
                </button>
              </form>

              <form onSubmit={handleCreateSubscriptionPlan} className="mystra-card rounded-3xl p-6 space-y-3">
                <h3 className="font-display text-lg font-bold text-[#F5D061]">
                  Criar Meu Clube de Assinatura
                </h3>
                <p className="text-xs text-[#9E92B5]">
                  Ofereça conteúdos exclusivos, lives fechadas e comunidade VIP com cobrança mensal para seguidores.
                </p>
                <input
                  type="text"
                  value={newPlanName}
                  onChange={(e) => setNewPlanName(e.target.value)}
                  placeholder="Nome do Clube (ex: Círculo da Lua)"
                  className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white"
                  required
                />
                <input
                  type="number"
                  step="0.50"
                  min="5"
                  value={newPlanPriceReais}
                  onChange={(e) => setNewPlanPriceReais(e.target.value)}
                  placeholder="Mensalidade (R$)"
                  className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white"
                  required
                />
                <textarea
                  rows={2}
                  value={newPlanDesc}
                  onChange={(e) => setNewPlanDesc(e.target.value)}
                  placeholder="Benefícios inclusos para assinantes..."
                  className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white"
                  required
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#2E1065] hover:bg-[#3B1580] border border-[#D4AF37] text-[#F5D061] font-extrabold text-xs"
                >
                  Publicar Clube de Assinatura
                </button>
              </form>
            </div>

            {/* Clubes de Assinatura Ativos (Reais do Banco) */}
            <div className="mystra-card border-[#D4AF37]/30 rounded-3xl p-6">
              <h3 className="font-display text-lg font-bold text-[#F5D061] mb-1">
                Clubes de Assinatura de Criadores &amp; Conta Base Gratuita
              </h3>
              <p className="text-xs text-[#A79EB8] mb-5">
                Criar conta, publicar vídeos e fazer lives é 100% gratuito. Abaixo estão os clubes pagos opcionais de criadores:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[#160F24] border border-white/15 rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-bold text-[#A79EB8]">Conta Pública &amp; Criador Base</span>
                    <h4 className="text-2xl font-black text-white mt-1">R$ 0,00 / mês</h4>
                    <ul className="text-xs text-[#D1C7E0] space-y-2 mt-4">
                      <li>✓ Assistir vídeos, lives e participar de comunidades</li>
                      <li>✓ Publicar vídeos/fotos e realizar MYSTRA LIVE grátis</li>
                      <li>✓ Receber presentes e vender no Marketplace</li>
                    </ul>
                  </div>
                  <div className="mt-5 py-2.5 text-center rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
                    Plano Base Sempre Gratuito
                  </div>
                </div>

                {subscriptionPlans.map((plan) => (
                  <div
                    key={plan.id}
                    className="bg-gradient-to-b from-[#2E1065]/45 to-[#160F24] border border-[#D4AF37]/60 rounded-2xl p-5 flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-xs font-bold text-[#F5D061]">
                        @{plan.creator?.username} • {plan._count?.subscriptions || 0} assinantes
                      </span>
                      <h4 className="text-lg font-bold text-white mt-1">{plan.name}</h4>
                      <p className="text-2xl font-black text-[#F5D061] mt-1">
                        R$ {(plan.priceCents / 100).toFixed(2)} / mês
                      </p>
                      <p className="text-xs text-[#D1C7E0] mt-3 leading-relaxed">{plan.description}</p>
                    </div>
                    <button
                      onClick={() => handleSubscribePlan(plan)}
                      className="mt-5 w-full py-2.5 rounded-xl mystra-gold-gradient text-black font-extrabold text-xs hover:brightness-110"
                    >
                      Assinar Clube Agora
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            TELA 13: PAINEL ADMINISTRATIVO MASTER — PROPRIETÁRIO
           =================================================================== */}
        {section === 'admin' && (
          <div className="p-6 max-w-6xl mx-auto space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#D4AF37]/25 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#D4AF37]">
                  Governança &amp; Controle Financeiro Centralizado
                </span>
                <h2 className="font-display text-2xl md:text-3xl font-bold mystra-gold-text mt-0.5">
                  Painel Administrativo — MYSTRA
                </h2>
              </div>

              {adminData ? (
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'overview', label: 'Dashboard', icon: BarChart3 },
                    { id: 'users', label: `Usuários (${adminData.users?.length || adminData.kpis.totalUsers})`, icon: Users },
                    { id: 'catalog', label: 'Catálogo & Presentes', icon: Gift },
                    { id: 'commissions', label: 'Comissões', icon: Sliders },
                    { id: 'payouts', label: 'Saques Pix', icon: CreditCard },
                    { id: 'moderation', label: 'Moderação', icon: ShieldAlert },
                    { id: 'audit', label: 'Auditoria', icon: Lock },
                  ].map((t) => {
                    const TabIcon = t.icon;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setAdminTab(t.id as any)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${
                          adminTab === t.id
                            ? 'mystra-gold-gradient text-[#06040A] border-[#D4AF37] font-bold'
                            : 'bg-[#100B18] text-[#C6BCD8] border-white/10 hover:border-[#D4AF37]/50'
                        }`}
                      >
                        <TabIcon className="w-3.5 h-3.5" strokeWidth={1.7} />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <button
                  onClick={() => setSection('auth')}
                  className="px-4 py-2.5 rounded-xl mystra-gold-gradient text-[#06040A] font-bold text-xs flex items-center gap-2"
                >
                  <Lock className="w-3.5 h-3.5" /> Entrar como Administrador
                </button>
              )}
            </div>

            {!adminData ? (
              <div className="mystra-card border-rose-500/35 rounded-3xl p-10 text-center max-w-lg mx-auto">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1A1228] border border-[#D4AF37]/40 flex items-center justify-center mb-4">
                  <Lock className="w-6 h-6 text-[#D4AF37]" strokeWidth={1.6} />
                </div>
                <h3 className="font-display text-xl font-bold text-white">Acesso Restrito (RBAC)</h3>
                <p className="text-xs text-[#9E92B5] mt-2 mb-6 leading-relaxed">
                  Esta área é exclusiva para o Proprietário e equipe autorizada da MYSTRA. Faça login com sua conta administrativa para continuar.
                </p>
                <button
                  onClick={() => setSection('auth')}
                  className="px-6 py-3 rounded-xl mystra-gold-gradient text-[#06040A] font-bold text-xs tracking-wide"
                >
                  Ir para Tela de Login
                </button>
              </div>
            ) : (
              <>
                {adminTab === 'overview' && (
                  <div className="space-y-6">
                    {/* KPIs Principais (Separando Receita Própria da MYSTRA vs. Saldo de Criadores) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-gradient-to-br from-[#2E1065] to-[#110D1A] border-2 border-[#D4AF37] rounded-2xl p-5">
                        <p className="text-xs text-[#F5D061] font-bold uppercase">
                          Receita Própria da MYSTRA
                        </p>
                        <p className="text-2xl font-black text-white mt-1">
                          R$ {(adminData.kpis.mystraNetRevenueCents / 100).toFixed(2)}
                        </p>
                        <p className={`text-[11px] mt-1 ${adminData.kpis.monthlyGrowthPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {adminData.kpis.monthlyGrowthPercent >= 0 ? '↑ +' : '↓ '}
                          {adminData.kpis.monthlyGrowthPercent}% nos últimos 30 dias ({adminData.kpis.activeUsersMonthly} contas ativas)
                        </p>
                      </div>

                      <div className="bg-[#110D1A] border border-[#D4AF37]/30 rounded-2xl p-5">
                        <p className="text-xs text-[#A79EB8] uppercase">Volume Bruto Transacionado (GMV)</p>
                        <p className="text-2xl font-black text-[#F5D061] mt-1">
                          R$ {(adminData.kpis.grossVolumeCents / 100).toFixed(2)}
                        </p>
                        <p className="text-[11px] text-[#A79EB8] mt-1">
                          Taxas PSP externas: R$ {(adminData.kpis.gatewayFeesCents / 100).toFixed(2)}
                        </p>
                      </div>

                      <div className="bg-[#110D1A] border border-emerald-500/30 rounded-2xl p-5">
                        <p className="text-xs text-[#A79EB8] uppercase">Valores Devidos aos Criadores</p>
                        <p className="text-2xl font-black text-emerald-400 mt-1">
                          R${' '}
                          {(
                            (adminData.kpis.totalCreatorAvailableCents +
                              adminData.kpis.totalCreatorPendingCents) /
                            100
                          ).toFixed(2)}
                        </p>
                        <p className="text-[11px] text-[#A79EB8] mt-1">
                          Saques pendentes: R$ {(adminData.kpis.pendingPayoutsCents / 100).toFixed(2)}
                        </p>
                      </div>

                      <div className="bg-[#110D1A] border border-[#D4AF37]/30 rounded-2xl p-5">
                        <p className="text-xs text-[#A79EB8] uppercase">Comunidade & Audiência Ao Vivo</p>
                        <p className="text-2xl font-black text-white mt-1">
                          {adminData.kpis.simultaneousLiveAudience.toLocaleString('pt-BR')} em Lives
                        </p>
                        <p className="text-[11px] text-[#F5D061] mt-1">
                          {adminData.kpis.totalUsers} contas • {adminData.kpis.totalCreators} criadores •{' '}
                          {adminData.kpis.totalViews.toLocaleString('pt-BR')} views
                        </p>
                      </div>
                    </div>

                    {/* Últimas Transações Conciliadas */}
                    <div className="bg-[#110D1A] border border-[#D4AF37]/30 rounded-2xl p-5">
                      <h3 className="text-sm font-bold text-[#F5D061] mb-3">
                        Conciliação Financeira em Tempo Real (Todas as Modalidades)
                      </h3>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-white/10 text-[#A79EB8]">
                              <th className="py-2">Modalidade</th>
                              <th className="py-2">Descrição</th>
                              <th className="py-2">Valor Bruto</th>
                              <th className="py-2">% Aplicada</th>
                              <th className="py-2 text-[#F5D061]">Receita MYSTRA</th>
                              <th className="py-2 text-emerald-400">Líquido Criador</th>
                              <th className="py-2">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {adminData.recentTransactions.map((tx: any) => (
                              <tr key={tx.id}>
                                <td className="py-2.5 font-bold text-[#F5D061]">{tx.modality}</td>
                                <td className="py-2.5 text-white">{tx.description}</td>
                                <td className="py-2.5">R$ {(tx.grossAmountCents / 100).toFixed(2)}</td>
                                <td className="py-2.5">{(tx.appliedPercentageBps / 100).toFixed(2)}%</td>
                                <td className="py-2.5 font-bold text-[#F5D061]">
                                  R$ {(tx.platformCommissionCents / 100).toFixed(2)}
                                </td>
                                <td className="py-2.5 font-bold text-emerald-400">
                                  R$ {(tx.creatorNetAmountCents / 100).toFixed(2)}
                                </td>
                                <td className="py-2.5">
                                  <span className="px-2 py-0.5 rounded bg-[#1C142B] border border-white/10">
                                    {tx.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA DE GESTÃO DE USUÁRIOS E CRIADORES CADASTRADOS (PAGINAÇÃO REAL NO BACKEND) */}
                {adminTab === 'users' && (
                  <div className="bg-[#110D1A] border border-[#D4AF37]/40 rounded-2xl p-6 space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-black text-[#F5D061]">
                          👥 Usuários e Criadores Cadastrados ({adminPagedData?.totalCount ?? (adminData.users?.length || 0)})
                        </h3>
                        <p className="text-xs text-[#A79EB8]">
                          Contas reais cadastradas aparecem primeiro. Use os filtros, busca e paginação abaixo.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {[
                          { id: 'all', label: `Todos (${(adminPagedData?.realCount ?? 0) + (adminPagedData?.demoCount ?? 0) || adminData.users?.length || 0})` },
                          {
                            id: 'real',
                            label: `Contas Reais (${adminPagedData?.realCount ?? (adminData.users || []).filter((u: any) => !u.isDemoData).length})`,
                          },
                          {
                            id: 'demo',
                            label: `Demo (${adminPagedData?.demoCount ?? (adminData.users || []).filter((u: any) => u.isDemoData).length})`,
                          },
                        ].map((flt) => (
                          <button
                            key={flt.id}
                            onClick={() => {
                              const nextOrigin = flt.id as 'all' | 'real' | 'demo';
                              setAdminUserOriginFilter(nextOrigin);
                              setAdminUsersPage(1);
                              fetchAdminUsersPage(1, nextOrigin, adminUserSearch, adminUsersPerPage);
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                              adminUserOriginFilter === flt.id
                                ? 'bg-[#D4AF37] text-black border-[#D4AF37]'
                                : 'bg-[#1C142B] text-[#D1C7E0] border-white/10 hover:border-[#D4AF37]/40'
                            }`}
                          >
                            {flt.label}
                          </button>
                        ))}
                        <input
                          type="text"
                          value={adminUserSearch}
                          onChange={(e) => {
                            const val = e.target.value;
                            setAdminUserSearch(val);
                            setAdminUsersPage(1);
                            fetchAdminUsersPage(1, adminUserOriginFilter, val, adminUsersPerPage);
                          }}
                          placeholder="Filtrar por nome, @usuário, e-mail..."
                          className="w-full sm:w-56 bg-[#1C142B] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2 text-xs text-white"
                        />
                        <select
                          value={adminUsersPerPage}
                          onChange={(e) => {
                            const nextLimit = Number(e.target.value);
                            setAdminUsersPerPage(nextLimit);
                            setAdminUsersPage(1);
                            fetchAdminUsersPage(1, adminUserOriginFilter, adminUserSearch, nextLimit);
                          }}
                          className="bg-[#1C142B] border border-[#D4AF37]/30 rounded-xl px-2.5 py-2 text-xs text-white"
                        >
                          <option value={6}>6 / página</option>
                          <option value={10}>10 / página</option>
                          <option value={20}>20 / página</option>
                        </select>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-white/10 text-[#A79EB8]">
                            <th className="py-2.5">Usuário</th>
                            <th className="py-2.5">E-mail / Tradição</th>
                            <th className="py-2.5">Papel & Status</th>
                            <th className="py-2.5">Carteira (Moedas / Pix)</th>
                            <th className="py-2.5">Ações Rápidas</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {(adminPagedData?.users ||
                            [...(adminData.users || [])]
                              .sort((a: any, b: any) => Number(Boolean(a.isDemoData)) - Number(Boolean(b.isDemoData)))
                              .slice(0, adminUsersPerPage)
                          ).map((u: any) => (
                              <tr key={u.id}>
                                <td className="py-3 pr-3">
                                  <div className="flex items-center gap-2.5">
                                    <img
                                      src={
                                        u.avatarUrl ||
                                        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
                                      }
                                      alt={u.displayName}
                                      className="w-9 h-9 rounded-full object-cover border border-[#D4AF37]/50"
                                    />
                                    <div>
                                      <p className="font-bold text-white flex items-center gap-1">
                                        {u.displayName}
                                        {u.isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-[#D4AF37]" />}
                                      </p>
                                      <p className="text-[11px] text-[#A79EB8]">
                                        @{u.username} • {u._count?.posts || 0} vídeos • {u._count?.followers || 0} seg.
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3 pr-3">
                                  <p className="text-white">{u.email}</p>
                                  <p className="text-[11px] text-[#F5D061]">{u.tradition || 'Universal'}</p>
                                </td>
                                <td className="py-3 pr-3">
                                  <span className="px-2 py-0.5 rounded bg-[#2E1065] text-[#F5D061] font-bold text-[10px]">
                                    {u.role}
                                  </span>{' '}
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                      u.status === 'ACTIVE'
                                        ? 'bg-emerald-950 text-emerald-400'
                                        : 'bg-rose-950 text-rose-400'
                                    }`}
                                  >
                                    {u.status}
                                  </span>
                                  <p className="text-[10px] text-[#A79EB8] mt-1">
                                    KYC: {u.kycStatus} {u.isDemoData ? '• [DEMO]' : '• Conta Real'}
                                  </p>
                                </td>
                                <td className="py-3 pr-3">
                                  <p className="text-[#F5D061] font-bold">{u.wallet?.coinBalance || 0} coins</p>
                                  <p className="text-emerald-400 text-[11px]">
                                    Disp.: R$ {((u.wallet?.availableBalanceCents || 0) / 100).toFixed(2)}
                                  </p>
                                </td>
                                <td className="py-3">
                                  {u.role !== 'OWNER' && (
                                    <div className="flex flex-wrap gap-1.5">
                                      <button
                                        onClick={async () => {
                                          if (!token) return;
                                          const res = await fetch(`${API_URL}/admin/users/${u.id}/manage`, {
                                            method: 'PATCH',
                                            headers: {
                                              'Content-Type': 'application/json',
                                              Authorization: `Bearer ${token}`,
                                            },
                                            body: JSON.stringify({
                                              isVerified: !u.isVerified,
                                              kycStatus: !u.isVerified ? 'APPROVED' : u.kycStatus,
                                            }),
                                          });
                                          if (res.ok) {
                                            notify(
                                              !u.isVerified
                                                ? `Selo e Monetização aprovados para @${u.username}!`
                                                : `Selo removido de @${u.username}.`
                                            );
                                            refreshAllData();
                                          }
                                        }}
                                        className="px-2.5 py-1.5 rounded-lg bg-[#D4AF37] text-black font-bold text-[10px]"
                                      >
                                        {u.isVerified ? 'Remover Selo' : '✓ Aprovar Selo'}
                                      </button>
                                      <button
                                        onClick={async () => {
                                          if (!token) return;
                                          const nextStatus = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                                          const res = await fetch(`${API_URL}/admin/users/${u.id}/manage`, {
                                            method: 'PATCH',
                                            headers: {
                                              'Content-Type': 'application/json',
                                              Authorization: `Bearer ${token}`,
                                            },
                                            body: JSON.stringify({ status: nextStatus }),
                                          });
                                          if (res.ok) {
                                            notify(
                                              nextStatus === 'SUSPENDED'
                                                ? `Conta @${u.username} suspensa.`
                                                : `Conta @${u.username} reativada!`
                                            );
                                            refreshAllData();
                                          }
                                        }}
                                        className={`px-2.5 py-1.5 rounded-lg font-bold text-[10px] ${
                                          u.status === 'ACTIVE'
                                            ? 'bg-rose-600 text-white'
                                            : 'bg-emerald-500 text-black'
                                        }`}
                                      >
                                        {u.status === 'ACTIVE' ? 'Suspender' : 'Reativar'}
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Barra de Paginação */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-white/10 text-xs">
                      <span className="text-[#A79EB8]">
                        Página <strong className="text-[#F5D061]">{adminPagedData?.page || adminUsersPage}</strong> de{' '}
                        <strong className="text-white">{adminPagedData?.totalPages || 1}</strong> •{' '}
                        {adminPagedData?.totalCount ?? (adminData.users?.length || 0)} usuário(s) encontrado(s)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          disabled={(adminPagedData?.page || adminUsersPage) <= 1}
                          onClick={() => {
                            const prev = Math.max(1, (adminPagedData?.page || adminUsersPage) - 1);
                            setAdminUsersPage(prev);
                            fetchAdminUsersPage(prev, adminUserOriginFilter, adminUserSearch, adminUsersPerPage);
                          }}
                          className="px-3.5 py-2 rounded-xl bg-[#1C142B] border border-[#D4AF37]/30 text-white font-bold disabled:opacity-40"
                        >
                          ← Anterior
                        </button>
                        <button
                          disabled={(adminPagedData?.page || adminUsersPage) >= (adminPagedData?.totalPages || 1)}
                          onClick={() => {
                            const next = Math.min(adminPagedData?.totalPages || 1, (adminPagedData?.page || adminUsersPage) + 1);
                            setAdminUsersPage(next);
                            fetchAdminUsersPage(next, adminUserOriginFilter, adminUserSearch, adminUsersPerPage);
                          }}
                          className="px-3.5 py-2 rounded-xl mystra-gold-gradient text-[#06040A] font-extrabold disabled:opacity-40"
                        >
                          Próxima →
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA DE CATÁLOGO ADMIN: PRESENTES VIRTUAIS & ITENS DO MARKETPLACE (CRIAR, EDITAR, REMOVER) */}
                {adminTab === 'catalog' && (
                  <div className="space-y-6">
                    {/* CRUD de Presentes Virtuais */}
                    <div className="bg-[#110D1A] border border-[#D4AF37]/40 rounded-2xl p-6 space-y-4">
                      <div>
                        <h3 className="text-lg font-black text-[#F5D061]">
                          🎁 Gerenciar Presentes Virtuais ({adminGiftsList.length})
                        </h3>
                        <p className="text-xs text-[#A79EB8]">
                          Crie novos presentes místicos, edite nome/emoji/valor em moedas ou remova presentes existentes.
                        </p>
                      </div>

                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!token || !giftNameInput.trim()) return;
                          const url = editingGiftId ? `${API_URL}/admin/gifts/${editingGiftId}` : `${API_URL}/admin/gifts`;
                          const method = editingGiftId ? 'PATCH' : 'POST';
                          const res = await fetch(url, {
                            method,
                            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                            body: JSON.stringify({
                              name: giftNameInput.trim(),
                              iconEmoji: giftEmojiInput.trim() || '🔮',
                              coinCost: Number(giftCoinsInput) || 50,
                              traditionCategory: giftCategoryInput.trim() || 'Universal',
                            }),
                          });
                          if (res.ok) {
                            notify(editingGiftId ? 'Presente atualizado!' : 'Novo presente criado na loja!');
                            setEditingGiftId(null);
                            setGiftNameInput('');
                            setGiftEmojiInput('🔮');
                            setGiftCoinsInput('100');
                            refreshAllData();
                          } else {
                            const d = await safeJson(res);
                            notify('Erro', d.error || 'Falha ao salvar presente.', 'error');
                          }
                        }}
                        className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 bg-[#1C142B] p-4 rounded-2xl border border-[#D4AF37]/25"
                      >
                        <input
                          type="text"
                          value={giftNameInput}
                          onChange={(e) => setGiftNameInput(e.target.value)}
                          placeholder="Nome (ex: Coroa Dourada)"
                          className="sm:col-span-2 bg-[#110D1A] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                          required
                        />
                        <input
                          type="text"
                          value={giftEmojiInput}
                          onChange={(e) => setGiftEmojiInput(e.target.value)}
                          placeholder="Emoji (ex: 👑)"
                          className="bg-[#110D1A] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                          required
                        />
                        <input
                          type="number"
                          min="1"
                          value={giftCoinsInput}
                          onChange={(e) => setGiftCoinsInput(e.target.value)}
                          placeholder="Moedas"
                          className="bg-[#110D1A] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                          required
                        />
                        <div className="flex gap-1.5">
                          <button
                            type="submit"
                            className="flex-1 py-2 px-3 rounded-xl mystra-gold-gradient text-[#06040A] font-extrabold text-xs"
                          >
                            {editingGiftId ? 'Salvar' : '+ Criar'}
                          </button>
                          {editingGiftId && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingGiftId(null);
                                setGiftNameInput('');
                              }}
                              className="px-2.5 py-2 rounded-xl bg-white/10 text-white text-xs"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </form>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {adminGiftsList.map((g: any) => (
                          <div
                            key={g.id}
                            className={`bg-[#1C142B] border rounded-2xl p-3.5 flex items-center justify-between gap-2 ${
                              g.isActive ? 'border-[#D4AF37]/30' : 'border-rose-500/30 opacity-60'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="text-2xl">{g.iconEmoji}</span>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white truncate">{g.name}</p>
                                <p className="text-[11px] text-[#F5D061]">
                                  {g.coinCost} coins (R$ {(g.baseValueCents / 100).toFixed(2)}) • {g.isActive ? 'Ativo' : 'Inativo'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => {
                                  setEditingGiftId(g.id);
                                  setGiftNameInput(g.name);
                                  setGiftEmojiInput(g.iconEmoji);
                                  setGiftCoinsInput(String(g.coinCost));
                                  setGiftCategoryInput(g.traditionCategory || 'Universal');
                                }}
                                className="p-1.5 rounded-lg bg-[#2E1065] text-[#F5D061]"
                                title="Editar presente"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={async () => {
                                  if (!token) return;
                                  const res = await fetch(`${API_URL}/admin/gifts/${g.id}`, {
                                    method: 'DELETE',
                                    headers: { Authorization: `Bearer ${token}` },
                                  });
                                  if (res.ok) {
                                    notify('Presente removido/desativado.');
                                    refreshAllData();
                                  }
                                }}
                                className="p-1.5 rounded-lg bg-rose-950 text-rose-300"
                                title="Remover presente"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* CRUD de Itens do Marketplace & Consultas */}
                    <div className="bg-[#110D1A] border border-[#D4AF37]/40 rounded-2xl p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-lg font-black text-[#F5D061]">
                            🛍️ Gerenciar Itens do Marketplace &amp; Consultas ({adminCatalog.products.length + adminCatalog.services.length})
                          </h3>
                          <p className="text-xs text-[#A79EB8]">
                            Edite preço/título/estoque, adicione novos itens ou remova qualquer anúncio da loja.
                          </p>
                        </div>
                        <button
                          onClick={() => setSellModalOpen(true)}
                          className="px-4 py-2 rounded-xl mystra-gold-gradient text-[#06040A] font-extrabold text-xs"
                        >
                          + Criar Novo Item / Consulta
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        {adminCatalog.products.map((prod: any) => (
                          <div
                            key={prod.id}
                            className={`bg-[#1C142B] border rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                              prod.isActive ? 'border-white/10' : 'border-rose-500/30 opacity-60'
                            }`}
                          >
                            {editingCatalogProdId === prod.id ? (
                              <div className="flex-1 flex flex-wrap gap-2 items-center">
                                <input
                                  type="text"
                                  value={catProdTitle}
                                  onChange={(e) => setCatProdTitle(e.target.value)}
                                  className="flex-1 min-w-[180px] bg-[#110D1A] border border-[#D4AF37] rounded-lg px-2.5 py-1.5 text-xs text-white"
                                />
                                <input
                                  type="number"
                                  step="0.5"
                                  value={catProdPriceReais}
                                  onChange={(e) => setCatProdPriceReais(e.target.value)}
                                  className="w-24 bg-[#110D1A] border border-[#D4AF37] rounded-lg px-2.5 py-1.5 text-xs text-white"
                                />
                                <input
                                  type="number"
                                  value={catProdStock}
                                  onChange={(e) => setCatProdStock(e.target.value)}
                                  className="w-20 bg-[#110D1A] border border-[#D4AF37] rounded-lg px-2.5 py-1.5 text-xs text-white"
                                />
                                <button
                                  onClick={async () => {
                                    if (!token) return;
                                    const res = await fetch(`${API_URL}/marketplace/products/${prod.id}`, {
                                      method: 'PATCH',
                                      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                      body: JSON.stringify({
                                        title: catProdTitle,
                                        priceCents: Math.round((parseFloat(catProdPriceReais) || 1) * 100),
                                        stockQuantity: Number(catProdStock) || 0,
                                      }),
                                    });
                                    if (res.ok) {
                                      setEditingCatalogProdId(null);
                                      notify('Item atualizado no Marketplace!');
                                      refreshAllData();
                                    }
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-500 text-black font-bold text-xs"
                                >
                                  Salvar
                                </button>
                                <button
                                  onClick={() => setEditingCatalogProdId(null)}
                                  className="px-2.5 py-1.5 rounded-lg bg-white/10 text-white text-xs"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <>
                                <div>
                                  <p className="text-xs font-bold text-white">
                                    {prod.title}{' '}
                                    {!prod.isActive && <span className="text-rose-400">(Inativo)</span>}
                                  </p>
                                  <p className="text-[11px] text-[#A79EB8]">
                                    Vendedor: @{prod.seller?.username} • R$ {(prod.priceCents / 100).toFixed(2)} • Estoque: {prod.stockQuantity}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    onClick={() => {
                                      setEditingCatalogProdId(prod.id);
                                      setCatProdTitle(prod.title);
                                      setCatProdPriceReais((prod.priceCents / 100).toFixed(2));
                                      setCatProdStock(String(prod.stockQuantity));
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-[#2E1065] text-[#F5D061] font-bold text-[11px]"
                                  >
                                    Editar
                                  </button>
                                  <button
                                    onClick={async () => {
                                      if (!token) return;
                                      const res = await fetch(`${API_URL}/marketplace/products/${prod.id}`, {
                                        method: 'DELETE',
                                        headers: { Authorization: `Bearer ${token}` },
                                      });
                                      if (res.ok) {
                                        notify('Item removido/desativado do Marketplace.');
                                        refreshAllData();
                                      }
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-rose-950 text-rose-300 font-bold text-[11px]"
                                  >
                                    Remover
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA DE CONFIGURAÇÃO INDIVIDUAL DE COMISSÕES (SEM FIXAR 16%!) */}
                {adminTab === 'commissions' && (
                  <div className="bg-[#110D1A] border border-[#D4AF37]/40 rounded-2xl p-6 space-y-5">
                    <div className="bg-gradient-to-r from-[#2E1065] to-[#1A1228] border border-[#D4AF37] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-black text-[#F5D061]">
                          💰 Definir Porcentagem Única para Todo o Marketplace
                        </h4>
                        <p className="text-xs text-[#D1C7E0]">
                          Aplique de uma só vez a sua taxa (%) em tudo que for vendido na loja (produtos físicos, digitais, livros, cursos e consultas).
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="95"
                          value={bulkMarketplacePercent}
                          onChange={(e) => setBulkMarketplacePercent(e.target.value)}
                          className="w-24 bg-[#110D1A] border border-[#D4AF37] rounded-xl px-3 py-2 text-xs text-white font-bold"
                        />
                        <button
                          onClick={async () => {
                            if (!token) return;
                            const bps = Math.round((parseFloat(bulkMarketplacePercent) || 0) * 100);
                            const res = await fetch(`${API_URL}/admin/commission-rules/marketplace-bulk`, {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                              body: JSON.stringify({ percentageBps: bps }),
                            });
                            if (res.ok) {
                              notify(
                                `Taxa do Marketplace atualizada para ${bulkMarketplacePercent}%!`,
                                'Todas as vendas de produtos e consultas já usam essa porcentagem.'
                              );
                              refreshAllData();
                            }
                          }}
                          className="px-4 py-2 rounded-xl mystra-gold-gradient text-[#06040A] font-extrabold text-xs"
                        >
                          Aplicar % em Tudo
                        </button>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-black text-[#F5D061]">
                        ⚙️ Configuração Dinâmica de Comissões da MYSTRA (Sem Fixar 16%)
                      </h3>
                      <p className="text-xs text-[#A79EB8]">
                        Altere a qualquer momento a comissão percentual (%) e a taxa fixa (R$) de cada modalidade comercial sem alterar uma linha de código-fonte.
                      </p>
                    </div>

                    <div className="space-y-3">
                      {adminData.commissionRules.map((rule: any) => {
                        const isEditing = editingRuleId === rule.id;
                        return (
                          <div
                            key={rule.id}
                            className="bg-[#1C142B] border border-[#D4AF37]/30 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                          >
                            <div>
                              <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#2E1065] text-[#F5D061] border border-[#D4AF37]/40">
                                Modalidade: {rule.modality}
                              </span>
                              <h4 className="text-sm font-bold text-white mt-1.5">{rule.name}</h4>
                              <p className="text-xs text-[#A79EB8]">
                                Prazo de segurança antifraude (Escrow): {rule.escrowDays} dias
                              </p>
                            </div>

                            {isEditing ? (
                              <div className="flex flex-wrap items-center gap-2">
                                <div>
                                  <label className="text-[10px] text-[#A79EB8] block">Comissão (%)</label>
                                  <input
                                    type="number"
                                    step="0.5"
                                    value={editingPercent}
                                    onChange={(e) => setEditingPercent(e.target.value)}
                                    className="w-24 bg-[#110D1A] border border-[#D4AF37] rounded-lg px-2.5 py-1.5 text-xs text-white"
                                  />
                                </div>
                                <div>
                                  <label className="text-[10px] text-[#A79EB8] block">Taxa Fixa (R$)</label>
                                  <input
                                    type="number"
                                    step="0.50"
                                    value={editingFixedReais}
                                    onChange={(e) => setEditingFixedReais(e.target.value)}
                                    className="w-24 bg-[#110D1A] border border-[#D4AF37] rounded-lg px-2.5 py-1.5 text-xs text-white"
                                  />
                                </div>
                                <button
                                  onClick={() => handleUpdateCommissionRule(rule.id)}
                                  className="px-4 py-2 rounded-xl bg-emerald-500 text-black font-extrabold text-xs mt-3"
                                >
                                  Salvar Regra
                                </button>
                                <button
                                  onClick={() => setEditingRuleId(null)}
                                  className="px-3 py-2 rounded-xl bg-white/10 text-white text-xs mt-3"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-4 shrink-0">
                                <div className="text-right">
                                  <p className="text-lg font-black text-[#F5D061] whitespace-nowrap">
                                    {(rule.percentageBps / 100).toFixed(2)}%
                                    {rule.fixedFeeCents > 0 &&
                                      ` + R$ ${(rule.fixedFeeCents / 100).toFixed(2)}`}
                                  </p>
                                  <p className="text-[10px] text-[#A79EB8]">Comissão MYSTRA ativa</p>
                                </div>
                                <button
                                  onClick={() => {
                                    setEditingRuleId(rule.id);
                                    setEditingPercent((rule.percentageBps / 100).toString());
                                    setEditingFixedReais((rule.fixedFeeCents / 100).toString());
                                  }}
                                  className="px-4 py-2 rounded-xl bg-[#D4AF37] text-black font-extrabold text-xs"
                                >
                                  Ajustar Taxa
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ABA DE GESTÃO DE SAQUES PIX */}
                {adminTab === 'payouts' && (
                  <div className="bg-[#110D1A] border border-[#D4AF37]/40 rounded-2xl p-6">
                    <h3 className="text-lg font-black text-[#F5D061] mb-4">
                      💸 Solicitações de Saque via Pix dos Criadores e Vendedores
                    </h3>
                    <div className="space-y-3">
                      {adminData.payoutRequests.map((p: any) => (
                        <div
                          key={p.id}
                          className="bg-[#1C142B] border border-white/10 rounded-xl p-4 flex items-center justify-between"
                        >
                          <div>
                            <span className="text-xs font-bold text-[#F5D061]">
                              Chave Pix ({p.pixKeyType}): {p.pixKey}
                            </span>
                            <p className="text-lg font-black text-white mt-0.5">
                              R$ {(p.netPayoutCents / 100).toFixed(2)}
                            </p>
                            <p className="text-xs text-[#A79EB8]">Status: {p.status}</p>
                          </div>
                          {p.status === 'REQUESTED' && (
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleProcessAdminPayout(p.id, 'APPROVE')}
                                className="px-4 py-2 rounded-xl bg-emerald-500 text-black font-extrabold text-xs"
                              >
                                Aprovar e Enviar Pix
                              </button>
                              <button
                                onClick={() => handleProcessAdminPayout(p.id, 'REJECT')}
                                className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold text-xs"
                              >
                                Rejeitar
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ABA DE MODERAÇÃO E DENÚNCIAS */}
                {adminTab === 'moderation' && (
                  <div className="bg-[#110D1A] border border-[#D4AF37]/40 rounded-2xl p-6">
                    <h3 className="text-lg font-black text-[#F5D061] mb-4">
                      🛡️ Fila de Denúncias e Moderação Humana (Com Justificativa Obrigatória)
                    </h3>
                    <div className="space-y-3">
                      {adminData.moderationReports.map((rep: any) => (
                        <div key={rep.id} className="bg-[#1C142B] border border-white/10 rounded-xl p-4">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-rose-400">
                              Motivo: {rep.reasonCategory} • Alvo: {rep.targetType}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded bg-black/50 text-[#F5D061]">
                              {rep.status}
                            </span>
                          </div>
                          <p className="text-sm text-white mt-2">{rep.description}</p>
                          {rep.decisionNotes ? (
                            <p className="text-xs text-emerald-400 mt-2">
                              Decisão Fundamentada: {rep.decisionNotes}
                            </p>
                          ) : (
                            <div className="mt-3 pt-3 border-t border-white/10 flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                value={modDecisionNotes[rep.id] || ''}
                                onChange={(e) =>
                                  setModDecisionNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))
                                }
                                placeholder="Justificativa humana obrigatória (ex: Violação das Diretrizes / Conteúdo lícito)"
                                className="flex-1 bg-[#110D1A] border border-[#D4AF37]/30 rounded-xl px-3 py-2 text-xs text-white"
                              />
                              <button
                                onClick={() => handleModerateReport(rep.id, 'ACTION_TAKEN')}
                                className="px-3.5 py-2 rounded-xl bg-rose-600 text-white font-bold text-xs shrink-0"
                              >
                                Aplicar Ação
                              </button>
                              <button
                                onClick={() => handleModerateReport(rep.id, 'DISMISSED')}
                                className="px-3.5 py-2 rounded-xl bg-emerald-500 text-black font-bold text-xs shrink-0"
                              >
                                Arquivar
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ABA DE LOGS DE AUDITORIA */}
                {adminTab === 'audit' && (
                  <div className="bg-[#110D1A] border border-[#D4AF37]/40 rounded-2xl p-6">
                    <h3 className="text-lg font-black text-[#F5D061] mb-4">
                      🔒 Logs de Auditoria Imutáveis (Operações Administrativas e Financeiras)
                    </h3>
                    <div className="space-y-2">
                      {adminData.auditLogs.map((log: any) => (
                        <div key={log.id} className="bg-[#1C142B] p-3 rounded-xl text-xs border border-white/5">
                          <div className="flex justify-between text-[#F5D061] font-bold">
                            <span>
                              Ação: {log.action} ({log.entityType})
                            </span>
                            <span>Operador: @{log.actor?.username} ({log.actorRole})</span>
                          </div>
                          {log.newValue && (
                            <p className="text-[11px] text-[#A79EB8] mt-1 font-mono break-all">
                              Registro: {log.newValue}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ===================================================================
            TELA 14: OS 14 DOCUMENTOS JURÍDICOS E DIRETRIZES DA COMUNIDADE (Seção 12)
           =================================================================== */}
        {section === 'legal' && (
          <div className="p-6 max-w-5xl mx-auto space-y-4">
            <div className="mb-4">
              <h2 className="text-2xl font-black text-[#F5D061]">
                Central Jurídica, Políticas e Regras de Uso — MYSTRA
              </h2>
              <p className="text-xs text-[#A79EB8]">
                Documentação completa em português brasileiro, alinhada à LGPD, Marco Civil da Internet, CDC, ECA e proteção universal à liberdade de crença.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  num: '01',
                  title: 'Termos de Uso da Plataforma MYSTRA',
                  summary:
                    'Regras gerais de elegibilidade, neutralidade espiritual entre todas as vertentes, contas públicas gratuitas e contas de criador sem mensalidade obrigatória.',
                },
                {
                  num: '02',
                  title: 'Política de Privacidade e Proteção de Dados (LGPD)',
                  summary:
                    'Tratamento ético de dados pessoais e proteção especial de dados sensíveis de convicção religiosa (Art. 11 da Lei 13.709/2018), com direito de exportação e exclusão.',
                },
                {
                  num: '03',
                  title: 'Política de Cookies e Sessões Seguras',
                  summary:
                    'Uso de cookies estritamente necessários para autenticação segura, proteção CSRF, antifraude e desempenho de streaming.',
                },
                {
                  num: '04',
                  title: 'Diretrizes da Comunidade (Respeito Universal)',
                  summary:
                    'Proibição rigorosa de intolerância religiosa (Lei 7.716/89), ameaças, extorsão espiritual, exploração de vulneráveis e falsas promessas médicas.',
                },
                {
                  num: '05',
                  title: 'Política de Conteúdo (Vídeos, Fotos e Lives)',
                  summary:
                    'Direitos autorais, autenticidade de transmissões ao vivo e classificação indicativa para temas complexos de ocultismo e rituais.',
                },
                {
                  num: '06',
                  title: 'Política de Monetização 360°',
                  summary:
                    'Regras de participação em Presentes Virtuais, Lives Pagas, Clubes de Assinatura, Conteúdos Exclusivos, Marketplace, Cursos, Consultas e Patrocínios.',
                },
                {
                  num: '07',
                  title: 'Política de Pagamentos, Comissões e Repasses Pix',
                  summary:
                    'Processamento centralizado via Split de Pagamento homologado, separação entre Saldo Pendente e Saldo Disponível e repasses via Pix titular.',
                },
                {
                  num: '08',
                  title: 'Política de Marketplace',
                  summary:
                    'Normas para comercialização de livros, baralhos, búzios, artesanatos e cursos, com vedação a itens ilícitos ou proibidos pela ANVISA/IBAMA.',
                },
                {
                  num: '09',
                  title: 'Política de Publicidade e Patrocínios (Mystra Ads)',
                  summary:
                    'Identificação obrigatória de conteúdos patrocinados conforme normas do CONAR e CDC e intermediação segura de campanhas de marcas.',
                },
                {
                  num: '10',
                  title: 'Política de Denúncias, Moderação Humana e Recurso',
                  summary:
                    'Fluxo transparente de denúncia, análise humana obrigatória, notificação fundamentada da decisão e direito de apelação/recurso.',
                },
                {
                  num: '11',
                  title: 'Política de Proteção de Menores (ECA)',
                  summary:
                    'Tolerância zero absoluta contra qualquer risco a menores, exigência de 18+ anos para monetização, KYC e compras financeiras.',
                },
                {
                  num: '12',
                  title: 'Política de Reembolsos, Estornos e Cancelamentos (CDC)',
                  summary:
                    'Respeito ao direito de arrependimento de 7 dias (Art. 49 do CDC), regras de consumo de moedas virtuais e tratamento de chargebacks.',
                },
                {
                  num: '13',
                  title: 'Regras para Criadores de Conteúdo',
                  summary:
                    'Boas práticas de produção, vedação à lavagem de moedas/auto-envio fraudulento e transparência de informes financeiros.',
                },
                {
                  num: '14',
                  title: 'Regras para Vendedores e Oraculistas',
                  summary:
                    'Fidelidade de catálogo, código de rastreio obrigatório para envios físicos e pontualidade em agendamentos de Tarot, Búzios e Consultas.',
                },
              ].map((doc) => (
                <div
                  key={doc.num}
                  className="bg-[#110D1A] border border-[#D4AF37]/30 rounded-2xl p-4 hover:border-[#D4AF37] transition"
                >
                  <span className="text-[10px] font-black px-2 py-0.5 rounded bg-[#2E1065] text-[#F5D061]">
                    DOCUMENTO OFICIAL #{doc.num}
                  </span>
                  <h3 className="text-sm font-extrabold text-white mt-2">{doc.title}</h3>
                  <p className="text-xs text-[#A79EB8] mt-1 leading-relaxed">{doc.summary}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* BARRA DE NAVEGAÇÃO INFERIOR FIXA PARA CELULAR (ESTILO TIKTOK / LUXO MÍSTICO) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0C0814]/95 backdrop-blur-xl border-t border-[#D4AF37]/25 px-3 py-2 flex items-center justify-around">
        {[
          { id: 'feed', label: 'Início', icon: Play },
          { id: 'communities', label: 'Comunidades', icon: Users },
          { id: 'publish', label: '', icon: PlusCircle, isCenter: true },
          { id: 'lives', label: 'LIVE', icon: Radio },
          { id: currentUser ? 'wallet' : 'auth', label: currentUser ? 'Carteira' : 'Entrar', icon: currentUser ? Wallet : Crown },
        ].map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          if (item.isCenter) {
            return (
              <button
                key="mobile-publish"
                onClick={() => setSection(currentUser ? 'publish' : 'auth')}
                className="-mt-5 w-12 h-12 rounded-2xl mystra-gold-gradient text-[#06040A] flex items-center justify-center shadow-[0_0_20px_rgba(212,175,55,0.5)] border-2 border-[#06040A]"
                aria-label="Publicar"
              >
                <PlusCircle className="w-6 h-6" strokeWidth={2} />
              </button>
            );
          }
          return (
            <button
              key={item.id}
              onClick={() => setSection(item.id as MainSection)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 transition ${
                active ? 'text-[#F5D061]' : 'text-[#8C7FA6]'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2 : 1.5} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* GAVETA MODAL DE COMENTÁRIOS ESTILO TIKTOK (ABRE AO CLICAR EM 💬 NO VÍDEO/FOTO) */}
      {commentsModalPostId && (() => {
        const modalPost = posts.find((p) => p.id === commentsModalPostId) || currentPost;
        if (!modalPost) return null;
        return (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4">
            <div className="bg-[#100B18] border-t-2 md:border-2 border-[#D4AF37]/60 rounded-t-3xl md:rounded-3xl w-full max-w-lg p-5 shadow-2xl max-h-[82vh] flex flex-col">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
                <div>
                  <h3 className="font-display text-base font-bold text-[#F5D061]">
                    Comentários ({modalPost.comments?.length || modalPost.commentsCount || 0})
                  </h3>
                  <p className="text-[11px] text-[#9E92B5] truncate max-w-xs">
                    @{modalPost.author?.username}
                  </p>
                </div>
                <button
                  onClick={() => setCommentsModalPostId(null)}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-white"
                  aria-label="Fechar comentários"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 mb-4">
                {modalPost.comments && modalPost.comments.length > 0 ? (
                  modalPost.comments.map((c: any) => (
                    <div key={c.id} className="bg-[#1A1228] p-3 rounded-xl border border-white/5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#F5D061]">@{c.author?.username}</span>
                        <span className="text-[10px] text-[#9E92B5]">{c.likesCount} curtidas</span>
                      </div>
                      <p className="text-xs text-[#F6F1FF] mt-1 leading-relaxed">{c.content}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#9E92B5] text-center py-8">
                    Nenhum comentário ainda. Seja o primeiro a comentar!
                  </p>
                )}
              </div>

              <div className="flex gap-2 pt-2 border-t border-white/10">
                <input
                  type="text"
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddComment(modalPost.id);
                  }}
                  placeholder="Escreva um comentário respeitoso..."
                  className="flex-1 bg-[#1A1228] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                />
                <button
                  onClick={() => handleAddComment(modalPost.id)}
                  className="px-4 py-2.5 rounded-xl mystra-gold-gradient text-[#06040A] font-bold text-xs"
                >
                  Enviar
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL GLOBAL DA LOJA DE PRESENTES VIRTUAIS (ROSA, TRIDENTE DE EXU, BODE, DRAGÃO, PORTAL...) */}
      {giftModalTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#110D1A] border-2 border-[#D4AF37] rounded-3xl max-w-2xl w-full p-6 shadow-[0_0_80px_rgba(212,175,55,0.35)]">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
              <div>
                <h3 className="text-lg font-black text-[#F5D061]">
                  🎁 Enviar Presente Místico para {giftModalTarget.receiverName}
                </h3>
                <p className="text-xs text-[#A79EB8]">
                  Seu saldo atual:{' '}
                  <strong className="text-[#F5D061]">{walletData?.coinBalance || 0} Mystra Coins coins</strong>
                </p>
              </div>
              <button
                onClick={() => setGiftModalTarget(null)}
                className="px-3 py-1 rounded-lg bg-white/10 text-xs text-white hover:bg-white/20"
              >
                Fechar ✕
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-96 overflow-y-auto p-1">
              {giftsCatalog.map((gift) => (
                <button
                  key={gift.id}
                  onClick={() => handleSendGift(gift)}
                  className="bg-[#1C142B] hover:bg-[#2E1065] border border-[#D4AF37]/40 rounded-2xl p-3 flex flex-col items-center text-center transition group"
                >
                  <span className="text-4xl group-hover:scale-125 transition">{gift.iconEmoji}</span>
                  <span className="text-xs font-extrabold text-white mt-2">{gift.name}</span>
                  <span className="text-[10px] text-[#A79EB8] line-clamp-1">{gift.traditionCategory}</span>
                  <span className="mt-2 px-3 py-1 rounded-full bg-[#D4AF37] text-black font-black text-xs">
                    {gift.coinCost} coins (R$ {(gift.baseValueCents / 100).toFixed(2)})
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
              <span className="text-[#A79EB8]">Precisa de mais moedas para enviar presentes especiais?</span>
              <button
                onClick={() => handleBuyCoins(1000)}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F5D061] text-black font-extrabold"
              >
                + Recarregar 1.000 Mystra Coins via Pix
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PERFIL PÚBLICO DO CRIADOR (AO CLICAR NO @USERNAME NO FEED) */}
      {publicProfile && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#100B18] border-2 border-[#D4AF37] rounded-3xl max-w-2xl w-full p-6 shadow-2xl max-h-[88vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div className="flex items-center gap-4">
                <img
                  src={publicProfile.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'}
                  alt={publicProfile.displayName}
                  className="w-16 h-16 rounded-full border-2 border-[#D4AF37] object-cover"
                />
                <div>
                  <h3 className="font-display text-lg font-bold text-white flex items-center gap-1.5">
                    {publicProfile.displayName}
                    {publicProfile.isVerified && <CheckCircle2 className="w-4 h-4 text-[#D4AF37]" />}
                  </h3>
                  <p className="text-xs text-[#F5D061]">
                    @{publicProfile.username} • {publicProfile.tradition}
                  </p>
                  <p className="text-[11px] text-[#9E92B5] mt-1">
                    {publicProfile._count?.followers || 0} seguidores • {publicProfile._count?.following || 0} seguindo •{' '}
                    {publicProfile._count?.posts || 0} publicações
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPublicProfile(null)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {publicProfile.bio && (
              <p className="text-xs text-[#D1C7E0] mt-3 leading-relaxed">{publicProfile.bio}</p>
            )}

            <div className="flex flex-wrap gap-2 mt-4">
              <button
                onClick={() => handleFollowAuthor(publicProfile.id, publicProfile.displayName)}
                className="px-4 py-2 rounded-xl mystra-gold-gradient text-black font-bold text-xs"
              >
                {followedAuthorIds[publicProfile.id] ? 'Seguindo' : 'Seguir Criador'}
              </button>
              <button
                onClick={() => {
                  setGiftModalTarget({
                    receiverId: publicProfile.id,
                    receiverName: publicProfile.displayName,
                  });
                  setPublicProfile(null);
                }}
                className="px-4 py-2 rounded-xl bg-[#2E1065] border border-[#D4AF37]/50 text-[#F5D061] font-bold text-xs"
              >
                Enviar Presente
              </button>
              {currentUser?.id !== publicProfile.id && (
                <button
                  onClick={() => {
                    if (!token) {
                      setPublicProfile(null);
                      setSection('auth');
                      return;
                    }
                    setSelectedMessageUserId(publicProfile.id);
                    setPublicProfile(null);
                    setSection('messages');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#1C142B] border border-[#D4AF37]/40 text-white font-bold text-xs"
                >
                  Enviar Mensagem
                </button>
              )}
            </div>

            {publicProfile.posts?.length > 0 && (
              <div className="mt-5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#9E92B5] mb-2.5">
                  Publicações de @{publicProfile.username}
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  {publicProfile.posts.slice(0, 6).map((p: any) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        const idx = posts.findIndex((item) => item.id === p.id);
                        if (idx >= 0) setActivePostIndex(idx);
                        setPublicProfile(null);
                        setSection('feed');
                      }}
                      className="aspect-[9/12] rounded-xl overflow-hidden border border-[#D4AF37]/25 relative group"
                    >
                      <img src={p.thumbnailUrl} alt={p.caption} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL INICIAR MYSTRA LIVE */}
      {startLiveModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleStartLive}
            className="bg-[#100B18] border-2 border-[#D4AF37] rounded-3xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#F5D061]">Iniciar MYSTRA LIVE</h3>
              <button type="button" onClick={() => setStartLiveModalOpen(false)} className="text-white/70">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#9E92B5]">
              Gratuito para todos os criadores. Conecta câmera/microfone se permitido e abre chat + presentes em tempo real.
            </p>
            <input
              type="text"
              value={newLiveTitle}
              onChange={(e) => setNewLiveTitle(e.target.value)}
              placeholder="Título da transmissão (ex: Tiragem de Tarot Ao Vivo)"
              className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white"
              required
            />
            <input
              type="text"
              value={newLiveTradition}
              onChange={(e) => setNewLiveTradition(e.target.value)}
              placeholder="Tradição / Tema"
              className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl mystra-gold-gradient text-black font-extrabold text-xs"
            >
              Entrar Ao Vivo Agora
            </button>
          </form>
        </div>
      )}

      {/* MODAL ANUNCIAR PRODUTO OU CONSULTA NO MARKETPLACE */}
      {sellModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateMarketplaceItem}
            className="bg-[#100B18] border-2 border-[#D4AF37] rounded-3xl max-w-md w-full p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#F5D061]">Anunciar na MYSTRA</h3>
              <button type="button" onClick={() => setSellModalOpen(false)} className="text-white/70">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSellKind('PRODUCT')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold border ${
                  sellKind === 'PRODUCT' ? 'mystra-gold-gradient text-black border-[#D4AF37]' : 'bg-[#160F24] text-white border-white/15'
                }`}
              >
                Produto / Livro / Curso
              </button>
              <button
                type="button"
                onClick={() => setSellKind('SERVICE')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold border ${
                  sellKind === 'SERVICE' ? 'mystra-gold-gradient text-black border-[#D4AF37]' : 'bg-[#160F24] text-white border-white/15'
                }`}
              >
                Consulta / Oráculo
              </button>
            </div>
            <input
              type="text"
              value={sellTitle}
              onChange={(e) => setSellTitle(e.target.value)}
              placeholder="Título do produto, curso ou consulta"
              className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white"
              required
            />
            <select
              value={sellCategory}
              onChange={(e) => setSellCategory(e.target.value)}
              className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white"
            >
              <option value="Livros & Grimórios">Livros &amp; Grimórios</option>
              <option value="Baralhos & Oráculos">Baralhos &amp; Oráculos</option>
              <option value="Cartas & Búzios">Cartas &amp; Búzios</option>
              <option value="Produtos Esotéricos & Artesanato">Produtos Esotéricos &amp; Artesanato</option>
              <option value="Cursos & Workshops">Cursos &amp; Workshops</option>
              <option value="Leitura de Cartas & Tarot">Consulta: Leitura de Cartas &amp; Tarot</option>
              <option value="Leitura de Búzios">Consulta: Leitura de Búzios</option>
            </select>
            <input
              type="number"
              step="0.50"
              min="5"
              value={sellPriceReais}
              onChange={(e) => setSellPriceReais(e.target.value)}
              placeholder="Preço (R$)"
              className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white"
              required
            />
            <textarea
              rows={3}
              value={sellDescription}
              onChange={(e) => setSellDescription(e.target.value)}
              placeholder="Descrição completa..."
              className="w-full bg-[#160F24] border border-[#D4AF37]/30 rounded-xl px-3.5 py-2.5 text-xs text-white"
              required
            />
            {sellKind === 'PRODUCT' && (
              <label className="flex items-center gap-2 text-xs text-[#D1C7E0]">
                <input
                  type="checkbox"
                  checked={sellIsDigital}
                  onChange={(e) => setSellIsDigital(e.target.checked)}
                  className="accent-[#D4AF37]"
                />
                Produto Digital / Curso Online (Entrega imediata)
              </label>
            )}
            <button
              type="submit"
              className="w-full py-3 rounded-xl mystra-gold-gradient text-black font-extrabold text-xs"
            >
              Publicar Agora
            </button>
          </form>
        </div>
      )}

      {/* MODAL DENUNCIAR CONTEÚDO / USUÁRIO */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReport}
            className="bg-[#100B18] border-2 border-rose-500/60 rounded-3xl max-w-md w-full p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-rose-400">
                Denunciar — {reportTarget.label}
              </h3>
              <button type="button" onClick={() => setReportTarget(null)} className="text-white/70">
                <X className="w-5 h-5" />
              </button>
            </div>
            <select
              value={reportCategory}
              onChange={(e) => setReportCategory(e.target.value)}
              className="w-full bg-[#160F24] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white"
            >
              <option value="RELIGIOUS_INTOLERANCE">Intolerância / Discriminação Religiosa</option>
              <option value="SCAM_FRAUD">Golpe, Fraude ou Extorsão Espiritual</option>
              <option value="HARASSMENT">Assédio ou Ameaças</option>
              <option value="MINOR_SAFETY">Risco a Menores</option>
              <option value="ILLEGAL_CONTENT">Conteúdo Ilegal</option>
              <option value="PRIVACY">Exposição de Dados Pessoais</option>
            </select>
            <textarea
              rows={3}
              value={reportDescription}
              onChange={(e) => setReportDescription(e.target.value)}
              placeholder="Descreva o ocorrido para análise humana da moderação..."
              className="w-full bg-[#160F24] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white"
              required
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs"
            >
              Enviar Denúncia
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
