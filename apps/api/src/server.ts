import express, { Request, Response } from 'express';
import cors from 'cors';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import crypto from 'crypto';
import { prisma } from '@mystra/database';
import {
  hashPassword,
  verifyPassword,
  signToken,
  requireAuth,
  requireRoles,
  AuthenticatedRequest,
} from './security';
import { calculateDynamicCommission } from './finance-engine';

export const app = express();
export const httpServer = http.createServer(app);
export const io = new SocketIOServer(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  },
});

app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '25mb' }));

// Rate Limiting em memória para proteção de segurança (Seção 13)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
app.use((req, res, next) => {
  const ip = req.ip || '127.0.0.1';
  const now = Date.now();
  const windowMs = 60_000;
  const maxReqs = 350;
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
  } else {
    entry.count++;
    if (entry.count > maxReqs) {
      res.status(429).json({ error: 'Muitas requisições. Aguarde um instante.' });
      return;
    }
  }
  next();
});

// ============================================================================
// 0. HEALTHCHECK & ECOSSISTEMA
// ============================================================================
app.get('/', (_req: Request, res: Response) => {
  res.json({
    platform: 'MYSTRA API',
    status: 'ONLINE',
    healthcheck: '/api/health',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/health', async (_req: Request, res: Response) => {
  const usersCount = await prisma.user.count();
  const giftsCount = await prisma.virtualGift.count();
  res.json({
    platform: 'MYSTRA',
    status: 'ONLINE',
    database: 'CONNECTED',
    usersCount,
    giftsCount,
    timestamp: new Date().toISOString(),
  });
});

// ============================================================================
// 1. AUTENTICAÇÃO, CADASTRO, LOGIN, RECUPERAÇÃO DE SENHA E PERFIL
// ============================================================================
app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const { email, username, password, displayName, tradition, city, state, isCreator } = req.body;
    if (!email || !username || !password || !displayName) {
      res.status(400).json({ error: 'Preencha todos os campos obrigatórios (e-mail, usuário, senha e nome).' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanUsername = String(username).trim().toLowerCase().replace(/[^a-z0-9_]/g, '');

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: cleanEmail }, { username: cleanUsername }] },
    });
    if (existing) {
      res.status(409).json({ error: 'E-mail ou nome de usuário já cadastrado na MYSTRA.' });
      return;
    }

    const user = await prisma.user.create({
      data: {
        email: cleanEmail,
        username: cleanUsername,
        passwordHash: hashPassword(password),
        displayName: String(displayName).trim(),
        tradition: tradition || 'Universalista / Buscador',
        city: city || 'São Paulo',
        state: state || 'SP',
        role: isCreator ? 'CREATOR' : 'USER',
        isCreator: Boolean(isCreator),
        termsAcceptedAt: new Date(),
        wallet: {
          create: {
            coinBalance: 100, // Bônus de boas-vindas de 100 Mystra Coins
            pendingBalanceCents: 0,
            availableBalanceCents: 0,
          },
        },
      },
      include: { wallet: true },
    });

    const token = signToken({ userId: user.id, username: user.username, role: user.role });
    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        tradition: user.tradition,
        role: user.role,
        isCreator: user.isCreator,
        wallet: user.wallet,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Erro ao criar conta.' });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      res.status(400).json({ error: 'Informe seu e-mail/usuário e senha.' });
      return;
    }

    const cleanId = String(identifier).trim().toLowerCase();
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: cleanId }, { username: cleanId }],
      },
      include: { wallet: true },
    });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Credenciais inválidas.' });
      return;
    }

    if (user.status === 'SUSPENDED' || user.status === 'BANNED') {
      res.status(403).json({ error: 'Esta conta encontra-se suspensa pela moderação da MYSTRA.' });
      return;
    }

    const token = signToken({ userId: user.id, username: user.username, role: user.role });
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        tradition: user.tradition,
        city: user.city,
        state: user.state,
        role: user.role,
        isCreator: user.isCreator,
        isVerified: user.isVerified,
        kycStatus: user.kycStatus,
        pixKey: user.pixKey,
        wallet: user.wallet,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Erro no login.' });
  }
});

app.post('/api/auth/google', async (req: Request, res: Response) => {
  try {
    const { idToken, accessToken } = req.body;
    if (!idToken && !accessToken) {
      res.status(400).json({ error: 'Token do Google ausente (idToken ou accessToken obrigatório).' });
      return;
    }

    let googleProfile: { email?: string; name?: string; picture?: string; email_verified?: boolean | string; aud?: string } = {};

    if (idToken) {
      const verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(String(idToken))}`
      );
      if (!verifyRes.ok) {
        res.status(401).json({ error: 'Token de identidade do Google inválido ou expirado.' });
        return;
      }
      googleProfile = (await verifyRes.json()) as any;
      const expectedClientIds = (process.env.GOOGLE_CLIENT_ID || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (expectedClientIds.length > 0 && googleProfile.aud && !expectedClientIds.includes(googleProfile.aud)) {
        res.status(401).json({ error: 'Token do Google não pertence a este aplicativo MYSTRA.' });
        return;
      }
    } else if (accessToken) {
      const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${String(accessToken)}` },
      });
      if (!userInfoRes.ok) {
        res.status(401).json({ error: 'Access token do Google inválido ou expirado.' });
        return;
      }
      googleProfile = (await userInfoRes.json()) as any;
    }

    if (!googleProfile.email) {
      res.status(400).json({ error: 'A conta Google não forneceu um endereço de e-mail válido.' });
      return;
    }

    const cleanEmail = googleProfile.email.trim().toLowerCase();
    let user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      include: { wallet: true },
    });

    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      const baseUsername = cleanEmail
        .split('@')[0]
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '')
        .slice(0, 18) || 'mystra_user';

      let uniqueUsername = baseUsername;
      const existsUsername = await prisma.user.findUnique({ where: { username: uniqueUsername } });
      if (existsUsername) {
        uniqueUsername = `${baseUsername}_${crypto.randomBytes(2).toString('hex')}`;
      }

      user = await prisma.user.create({
        data: {
          email: cleanEmail,
          username: uniqueUsername,
          passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
          displayName: googleProfile.name || uniqueUsername,
          avatarUrl: googleProfile.picture || null,
          tradition: 'Universalista / Buscador',
          role: 'USER',
          isCreator: false,
          termsAcceptedAt: new Date(),
          wallet: {
            create: {
              coinBalance: 100,
              pendingBalanceCents: 0,
              availableBalanceCents: 0,
            },
          },
        },
        include: { wallet: true },
      });
    } else {
      if (user.status === 'SUSPENDED' || user.status === 'BANNED') {
        res.status(403).json({ error: 'Esta conta encontra-se suspensa pela moderação da MYSTRA.' });
        return;
      }
      if (!user.avatarUrl && googleProfile.picture) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { avatarUrl: googleProfile.picture },
          include: { wallet: true },
        });
      }
    }

    const token = signToken({ userId: user.id, username: user.username, role: user.role });
    res.json({
      token,
      isNewUser,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        tradition: user.tradition,
        city: user.city,
        state: user.state,
        role: user.role,
        isCreator: user.isCreator,
        isVerified: user.isVerified,
        kycStatus: user.kycStatus,
        pixKey: user.pixKey,
        wallet: user.wallet,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Erro ao autenticar com o Google.' });
  }
});

app.post('/api/auth/recover-password', async (req: Request, res: Response) => {
  try {
    const { email, newPassword } = req.body;
    if (!email) {
      res.status(400).json({ error: 'Informe o e-mail cadastrado.' });
      return;
    }
    const user = await prisma.user.findUnique({ where: { email: String(email).trim().toLowerCase() } });
    if (!user) {
      res.status(404).json({ error: 'Nenhuma conta localizada com este e-mail.' });
      return;
    }

    const resetToken = crypto.randomBytes(16).toString('hex');
    const updateData: any = {
      passwordResetToken: resetToken,
      passwordResetExpires: new Date(Date.now() + 3600_000),
    };

    if (newPassword && String(newPassword).length >= 6) {
      updateData.passwordHash = hashPassword(String(newPassword));
    }

    await prisma.user.update({
      where: { id: user.id },
      data: updateData,
    });

    res.json({
      message: newPassword
        ? 'Senha redefinida com sucesso!'
        : 'Código de recuperação gerado e enviado.',
      resetToken,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    include: {
      wallet: true,
      _count: {
        select: {
          followers: true,
          following: true,
          posts: true,
        },
      },
    },
  });
  if (!user) {
    res.status(404).json({ error: 'Usuário não encontrado.' });
    return;
  }
  res.json({ user });
});

// Ativar Conta de Criador gratuitamente / Atualizar Perfil & Chave Pix
app.patch('/api/users/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { displayName, bio, tradition, city, state, isCreator, pixKey, pixKeyType, documentCpfCnpj } = req.body;
    const current = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!current) {
      res.status(404).json({ error: 'Usuário não encontrado.' });
      return;
    }

    const becomeCreator = isCreator !== undefined ? Boolean(isCreator) : current.isCreator;
    const newRole =
      current.role === 'USER' && becomeCreator
        ? 'CREATOR'
        : current.role;

    const updated = await prisma.user.update({
      where: { id: current.id },
      data: {
        displayName: displayName ?? current.displayName,
        bio: bio ?? current.bio,
        tradition: tradition ?? current.tradition,
        city: city ?? current.city,
        state: state ?? current.state,
        isCreator: becomeCreator,
        role: newRole,
        pixKey: pixKey ?? current.pixKey,
        pixKeyType: pixKeyType ?? current.pixKeyType,
        documentCpfCnpj: documentCpfCnpj ?? current.documentCpfCnpj,
        kycStatus: documentCpfCnpj && pixKey ? 'APPROVED' : current.kycStatus,
      },
      include: { wallet: true },
    });

    res.json({ user: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Perfil Público Completo de Qualquer Usuário / Criador (para clique no @username)
app.get('/api/users/:username/profile', async (req: Request, res: Response) => {
  try {
    const cleanUsername = String(req.params.username).replace(/^@/, '').toLowerCase();
    const user = await prisma.user.findUnique({
      where: { username: cleanUsername },
      select: {
        id: true,
        username: true,
        displayName: true,
        bio: true,
        avatarUrl: true,
        bannerUrl: true,
        tradition: true,
        city: true,
        state: true,
        isCreator: true,
        isVerified: true,
        createdAt: true,
        posts: {
          orderBy: { createdAt: 'desc' },
          take: 24,
        },
        products: {
          where: { isActive: true },
          orderBy: { createdAt: 'desc' },
        },
        serviceOfferings: {
          where: { isActive: true },
        },
        subscriptionPlans: {
          where: { isActive: true },
        },
        _count: {
          select: { followers: true, following: true, posts: true },
        },
      },
    });
    if (!user) {
      res.status(404).json({ error: 'Perfil não encontrado.' });
      return;
    }
    res.json({ profile: user });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Diretório autenticado de usuários para seleção real em Mensagens Diretas (excluindo bloqueios ativos)
app.get('/api/users/directory', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const blocks = await prisma.userBlock.findMany({
      where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
      select: { blockerId: true, blockedId: true },
    });
    const excludedIds = new Set<string>([userId]);
    for (const b of blocks) {
      excludedIds.add(b.blockerId === userId ? b.blockedId : b.blockerId);
    }

    const users = await prisma.user.findMany({
      where: {
        id: { notIn: Array.from(excludedIds) },
        status: 'ACTIVE',
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        tradition: true,
        isCreator: true,
        isVerified: true,
      },
      orderBy: [{ isVerified: 'desc' }, { isCreator: 'desc' }, { displayName: 'asc' }],
      take: 100,
    });

    res.json({ users });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 1.5. UPLOAD & STREAMING REAL DE FOTOS E VÍDEOS (COM SUPORTE HTTP RANGE 206)
// ============================================================================
app.post('/api/media/upload', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { dataBase64, mimeType, fileName } = req.body;
    if (!dataBase64 || !mimeType) {
      res.status(400).json({ error: 'Arquivo inválido. Selecione uma foto ou vídeo.' });
      return;
    }

    const cleanMime = String(mimeType).toLowerCase();
    const isImage = cleanMime.startsWith('image/');
    const isVideo = cleanMime.startsWith('video/');
    if (!isImage && !isVideo) {
      res.status(400).json({ error: 'Apenas arquivos de foto (JPG, PNG, WEBP) ou vídeo (MP4, MOV, WEBM) são permitidos.' });
      return;
    }

    // Remove prefixo data:image/...;base64, se presente
    const pureBase64 = String(dataBase64).includes(',')
      ? String(dataBase64).split(',')[1]
      : String(dataBase64);

    const buffer = Buffer.from(pureBase64, 'base64');
    const maxBytes = isVideo ? 16 * 1024 * 1024 : 5 * 1024 * 1024;
    if (buffer.length > maxBytes) {
      res.status(413).json({
        error: isVideo
          ? 'Vídeo muito grande para o plano gratuito (máximo 16 MB). Envie um vídeo curto estilo TikTok.'
          : 'Foto muito grande (máximo 5 MB).',
      });
      return;
    }

    const asset = await prisma.mediaAsset.create({
      data: {
        uploaderId: req.user!.userId,
        mimeType: cleanMime,
        fileName: fileName ? String(fileName).slice(0, 120) : null,
        sizeBytes: buffer.length,
        data: buffer,
      },
      select: { id: true, mimeType: true, sizeBytes: true },
    });

    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
    const host = req.headers['x-forwarded-host'] || req.get('host');
    const fullUrl = `${protocol}://${host}/api/media/${asset.id}`;

    res.status(201).json({
      id: asset.id,
      url: fullUrl,
      mediaType: isVideo ? 'VIDEO' : 'IMAGE',
      mimeType: asset.mimeType,
      sizeBytes: asset.sizeBytes,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Erro ao fazer upload da mídia.' });
  }
});

app.get('/api/media/:id', async (req: Request, res: Response) => {
  try {
    const asset = await prisma.mediaAsset.findUnique({ where: { id: String(req.params.id) } });
    if (!asset) {
      res.status(404).json({ error: 'Mídia não encontrada.' });
      return;
    }

    const buffer = Buffer.from(asset.data);
    const total = buffer.length;
    const range = req.headers.range;

    res.setHeader('Content-Type', asset.mimeType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : total - 1;
      if (isNaN(start) || isNaN(end) || start >= total || end >= total) {
        res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
        return;
      }
      const chunk = buffer.subarray(start, end + 1);
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', chunk.length);
      res.end(chunk);
    } else {
      res.setHeader('Content-Length', total);
      res.end(buffer);
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 2. REDE SOCIAL: FEED VERTICAL, VÍDEOS, CURTIDAS, COMENTÁRIOS, BUSCA, TEMPLOS
// ============================================================================
app.get('/api/feed', async (req: Request, res: Response) => {
  try {
    const { tradition, search, tab, authorId, followerId } = req.query;
    const where: any = {};

    if (tradition && tradition !== 'Todas') {
      where.traditionTag = { contains: String(tradition) };
    }
    if (authorId) {
      where.authorId = String(authorId);
    }
    if (tab === 'following' && followerId) {
      const follows = await prisma.follow.findMany({
        where: { followerId: String(followerId) },
        select: { followingId: true },
      });
      const followingIds = follows.map((f) => f.followingId);
      where.authorId = { in: followingIds.length > 0 ? followingIds : ['__none__'] };
    }
    if (search) {
      where.OR = [
        { caption: { contains: String(search) } },
        { traditionTag: { contains: String(search) } },
        { hashtags: { contains: String(search) } },
      ];
    }

    const posts = await prisma.post.findMany({
      where,
      include: {
        author: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            tradition: true,
            isVerified: true,
            isCreator: true,
          },
        },
        spiritualCenter: {
          select: { id: true, name: true, slug: true, city: true, state: true },
        },
        comments: {
          include: {
            author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
      orderBy: tab === 'trending' ? { likesCount: 'desc' } : { createdAt: 'desc' },
    });

    res.json({ posts });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/posts', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      caption,
      mediaType,
      videoUrl,
      thumbnailUrl,
      traditionTag,
      hashtags,
      locationName,
      visibility,
      priceCents,
      communityId,
      spiritualCenterId,
    } = req.body;

    if (!caption || String(caption).trim().length === 0) {
      res.status(400).json({ error: 'A legenda da publicação é obrigatória.' });
      return;
    }

    const resolvedMediaType = mediaType === 'IMAGE' ? 'IMAGE' : 'VIDEO';
    const post = await prisma.post.create({
      data: {
        authorId: req.user!.userId,
        caption: String(caption).trim(),
        mediaType: resolvedMediaType,
        videoUrl: resolvedMediaType === 'VIDEO' ? (videoUrl || null) : null,
        thumbnailUrl:
          thumbnailUrl ||
          (resolvedMediaType === 'IMAGE' ? videoUrl : null) ||
          'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
        traditionTag: traditionTag || 'Universal',
        hashtags: Array.isArray(hashtags) ? JSON.stringify(hashtags) : JSON.stringify(['#mystra', '#espiritualidade']),
        locationName: locationName || 'Brasil',
        visibility: visibility || 'PUBLIC',
        priceCents: Number(priceCents) || 0,
        communityId: communityId || null,
        spiritualCenterId: spiritualCenterId || null,
      },
      include: {
        author: {
          select: { id: true, username: true, displayName: true, avatarUrl: true, tradition: true, isVerified: true },
        },
        comments: true,
      },
    });

    res.status(201).json({ post });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/posts/:id/like', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const postId = String(req.params.id);
    const userId = req.user!.userId;

    const existing = await prisma.postLike.findUnique({
      where: { postId_userId: { postId, userId } },
    });

    if (existing) {
      await prisma.postLike.delete({ where: { id: existing.id } });
      const updated = await prisma.post.update({
        where: { id: postId },
        data: { likesCount: { decrement: 1 } },
      });
      res.json({ liked: false, likesCount: updated.likesCount });
    } else {
      await prisma.postLike.create({ data: { postId, userId } });
      const updated = await prisma.post.update({
        where: { id: postId },
        data: { likesCount: { increment: 1 } },
      });
      res.json({ liked: true, likesCount: updated.likesCount });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/posts/:id/bookmark', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const postId = String(req.params.id);
    const userId = req.user!.userId;
    const existing = await prisma.postBookmark.findUnique({
      where: { postId_userId: { postId, userId } },
    });
    if (existing) {
      await prisma.postBookmark.delete({ where: { id: existing.id } });
      const updated = await prisma.post.update({
        where: { id: postId },
        data: { savesCount: { decrement: 1 } },
      });
      res.json({ saved: false, savesCount: updated.savesCount });
    } else {
      await prisma.postBookmark.create({ data: { postId, userId } });
      const updated = await prisma.post.update({
        where: { id: postId },
        data: { savesCount: { increment: 1 } },
      });
      res.json({ saved: true, savesCount: updated.savesCount });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/posts/:id/share', async (req: Request, res: Response) => {
  try {
    const postId = String(req.params.id);
    const updated = await prisma.post.update({
      where: { id: postId },
      data: { sharesCount: { increment: 1 } },
    });
    res.json({ sharesCount: updated.sharesCount });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Registrar visualização e histórico
app.post('/api/posts/:id/view', async (req: Request, res: Response) => {
  try {
    const postId = String(req.params.id);
    const updated = await prisma.post.update({
      where: { id: postId },
      data: { viewsCount: { increment: 1 } },
    });
    res.json({ viewsCount: updated.viewsCount });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Desbloquear Conteúdo Exclusivo (Pay-Per-View) com cálculo de comissão dinâmico
app.post('/api/posts/:id/unlock', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const postId = String(req.params.id);
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post) {
      res.status(404).json({ error: 'Publicação não encontrada.' });
      return;
    }
    if (post.priceCents <= 0) {
      res.json({ unlocked: true, post });
      return;
    }

    const calc = await calculateDynamicCommission({
      modality: 'EXCLUSIVE_CONTENT',
      grossAmountCents: post.priceCents,
      paymentMethod: 'PIX',
      specificUserId: post.authorId,
    });

    const finTx = await prisma.$transaction(async (tx) => {
      const createdTx = await tx.financialTransaction.create({
        data: {
          idempotencyKey: `ppv_${post.id}_${req.user!.userId}_${Date.now()}`,
          modality: 'EXCLUSIVE_CONTENT',
          status: 'AVAILABLE',
          buyerId: req.user!.userId,
          beneficiaryId: post.authorId,
          commissionRuleId: calc.ruleId,
          description: `Desbloqueio Conteúdo Exclusivo: ${post.caption.slice(0, 60)}`,
          paymentMethod: 'PIX',
          grossAmountCents: calc.grossAmountCents,
          externalGatewayFeeCents: calc.externalGatewayFeeCents,
          platformCommissionCents: calc.platformCommissionCents,
          creatorNetAmountCents: calc.creatorNetAmountCents,
          appliedPercentageBps: calc.appliedPercentageBps,
          appliedFixedFeeCents: calc.appliedFixedFeeCents,
        },
      });

      const authorWallet = await tx.wallet.upsert({
        where: { userId: post.authorId },
        update: {
          availableBalanceCents: { increment: calc.creatorNetAmountCents },
          totalEarnedCents: { increment: calc.creatorNetAmountCents },
        },
        create: {
          userId: post.authorId,
          availableBalanceCents: calc.creatorNetAmountCents,
          totalEarnedCents: calc.creatorNetAmountCents,
        },
      });

      await tx.ledgerEntry.create({
        data: {
          walletId: authorWallet.id,
          financialTransactionId: createdTx.id,
          entryType: 'RELEASE_TO_AVAILABLE',
          amountCents: calc.creatorNetAmountCents,
          balanceAfterCents: authorWallet.availableBalanceCents,
          description: `Venda de Conteúdo Exclusivo (Líquido: R$ ${(calc.creatorNetAmountCents / 100).toFixed(2)})`,
        },
      });

      return createdTx;
    });

    res.status(201).json({ unlocked: true, financialTransaction: finTx, commissionBreakdown: calc });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/posts/:id/comments', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const postId = String(req.params.id);
    const { content, parentId } = req.body;
    if (!content || String(content).trim().length === 0) {
      res.status(400).json({ error: 'Comentário vazio.' });
      return;
    }

    const comment = await prisma.comment.create({
      data: {
        postId,
        authorId: req.user!.userId,
        content: String(content).trim(),
        parentId: parentId || null,
      },
      include: {
        author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });

    await prisma.post.update({
      where: { id: postId },
      data: { commentsCount: { increment: 1 } },
    });

    res.status(201).json({ comment });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/users/:id/follow', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const followingId = String(req.params.id);
    const followerId = req.user!.userId;
    if (followerId === followingId) {
      res.status(400).json({ error: 'Você não pode seguir a si mesmo.' });
      return;
    }
    const existing = await prisma.follow.findUnique({
      where: { followerId_followingId: { followerId, followingId } },
    });
    if (existing) {
      await prisma.follow.delete({ where: { id: existing.id } });
      res.json({ following: false });
    } else {
      await prisma.follow.create({ data: { followerId, followingId } });
      await prisma.notification.create({
        data: {
          userId: followingId,
          type: 'FOLLOW',
          title: 'Novo Seguidor na MYSTRA!',
          body: `@${req.user!.username} começou a seguir seu perfil espiritual.`,
        },
      });
      res.json({ following: true });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Comunidades, Templos/Terreiros e Eventos
app.get('/api/communities', async (_req: Request, res: Response) => {
  const communities = await prisma.community.findMany({
    orderBy: { membersCount: 'desc' },
  });
  res.json({ communities });
});

app.post('/api/communities/:id/join', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const communityId = String(req.params.id);
    const userId = req.user!.userId;
    const existing = await prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId, userId } },
    });
    if (existing) {
      res.json({ joined: true, message: 'Você já faz parte desta comunidade.' });
      return;
    }
    await prisma.communityMember.create({ data: { communityId, userId } });
    const updated = await prisma.community.update({
      where: { id: communityId },
      data: { membersCount: { increment: 1 } },
    });
    res.json({ joined: true, membersCount: updated.membersCount });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/spiritual-centers', async (_req: Request, res: Response) => {
  const centers = await prisma.spiritualCenter.findMany({
    include: { owner: { select: { id: true, displayName: true, username: true, avatarUrl: true } } },
    orderBy: { followersCount: 'desc' },
  });
  res.json({ centers });
});

app.get('/api/events', async (_req: Request, res: Response) => {
  const events = await prisma.spiritualEvent.findMany({
    include: {
      organizer: { select: { id: true, displayName: true, username: true, avatarUrl: true } },
      spiritualCenter: { select: { id: true, name: true, city: true, state: true } },
    },
    orderBy: { startDate: 'asc' },
  });
  res.json({ events });
});

app.post('/api/events/:id/ticket', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const event = await prisma.spiritualEvent.findUnique({ where: { id: String(req.params.id) } });
    if (!event) {
      res.status(404).json({ error: 'Evento não encontrado.' });
      return;
    }

    let financialTxId: string | null = null;
    if (event.ticketPriceCents > 0) {
      const calc = await calculateDynamicCommission({
        modality: 'EVENT_TICKET',
        grossAmountCents: event.ticketPriceCents,
        paymentMethod: 'PIX',
      });

      const tx = await prisma.financialTransaction.create({
        data: {
          idempotencyKey: `evt_${event.id}_${req.user!.userId}_${Date.now()}`,
          modality: 'EVENT_TICKET',
          status: 'ESCROW_HOLD',
          buyerId: req.user!.userId,
          beneficiaryId: event.organizerId,
          commissionRuleId: calc.ruleId,
          description: `Ingresso Evento: ${event.title}`,
          paymentMethod: 'PIX',
          grossAmountCents: calc.grossAmountCents,
          externalGatewayFeeCents: calc.externalGatewayFeeCents,
          platformCommissionCents: calc.platformCommissionCents,
          creatorNetAmountCents: calc.creatorNetAmountCents,
          appliedPercentageBps: calc.appliedPercentageBps,
          appliedFixedFeeCents: calc.appliedFixedFeeCents,
        },
      });
      financialTxId = tx.id;

      await prisma.wallet.update({
        where: { userId: event.organizerId },
        data: {
          pendingBalanceCents: { increment: calc.creatorNetAmountCents },
          totalEarnedCents: { increment: calc.creatorNetAmountCents },
        },
      });
    }

    const ticket = await prisma.eventTicket.create({
      data: {
        eventId: event.id,
        buyerId: req.user!.userId,
        qrCodeToken: `MYSTRA-EVT-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
        paidCents: event.ticketPriceCents,
        transactionId: financialTxId,
      },
    });

    await prisma.spiritualEvent.update({
      where: { id: event.id },
      data: { ticketsSold: { increment: 1 } },
    });

    res.status(201).json({ ticket });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 3. MYSTRA LIVE & SISTEMA DE PRESENTES VIRTUAIS (ROSA, TRIDENTE, BODE, DRAGÃO...)
// ============================================================================
app.get('/api/lives', async (_req: Request, res: Response) => {
  const lives = await prisma.liveStream.findMany({
    where: { status: 'LIVE' },
    include: {
      host: {
        select: {
          id: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          tradition: true,
          isVerified: true,
        },
      },
      chatMessages: {
        orderBy: { createdAt: 'desc' },
        take: 30,
      },
    },
    orderBy: { viewerCountCurrent: 'desc' },
  });
  res.json({ lives });
});

app.post('/api/lives', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, tradition, isExclusive, ticketPriceCents } = req.body;
    if (!title) {
      res.status(400).json({ error: 'Informe o título da transmissão ao vivo.' });
      return;
    }

    const live = await prisma.liveStream.create({
      data: {
        hostId: req.user!.userId,
        title: String(title).trim(),
        tradition: tradition || 'Universal',
        thumbnailUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
        status: 'LIVE',
        streamKey: `mystra_live_${crypto.randomBytes(8).toString('hex')}`,
        playbackUrl: 'https://assets.mixkit.co/videos/preview/mixkit-candles-lit-in-a-dark-room-42874-large.mp4',
        isExclusive: Boolean(isExclusive),
        ticketPriceCents: Number(ticketPriceCents) || 0,
        viewerCountCurrent: 1,
        viewerCountPeak: 1,
      },
      include: {
        host: { select: { id: true, username: true, displayName: true, avatarUrl: true, tradition: true } },
      },
    });

    res.status(201).json({ live });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/lives/:id/end', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const live = await prisma.liveStream.findUnique({ where: { id: String(req.params.id) } });
    if (!live) {
      res.status(404).json({ error: 'Live não encontrada.' });
      return;
    }
    if (live.hostId !== req.user!.userId && !['OWNER', 'ADMIN', 'MODERATOR'].includes(req.user!.role)) {
      res.status(403).json({ error: 'Apenas o host ou moderador pode encerrar esta transmissão.' });
      return;
    }
    const updated = await prisma.liveStream.update({
      where: { id: live.id },
      data: { status: 'ENDED', endedAt: new Date() },
    });
    res.json({ live: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/lives/:id/chat', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const liveStreamId = String(req.params.id);
    const { message } = req.body;
    if (!message || String(message).trim().length === 0) {
      res.status(400).json({ error: 'Mensagem vazia.' });
      return;
    }

    const sender = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    const chatMsg = await prisma.liveChatMessage.create({
      data: {
        liveStreamId,
        senderId: req.user!.userId,
        senderName: sender?.displayName || req.user!.username,
        senderAvatar: sender?.avatarUrl,
        message: String(message).trim(),
      },
    });

    io.to(`live_${liveStreamId}`).emit('live:chat', chatMsg);
    res.status(201).json({ chatMessage: chatMsg });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/gifts', async (_req: Request, res: Response) => {
  const gifts = await prisma.virtualGift.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
  });
  res.json({ gifts });
});

// Compra de Pacotes de Moedas (Mystra Coins)
app.post('/api/wallet/buy-coins', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { coinsAmount, paymentMethod, idempotencyKey } = req.body;
    const coins = Number(coinsAmount);
    if (!coins || coins <= 0 || !Number.isInteger(coins)) {
      res.status(400).json({ error: 'Quantidade de moedas inválida.' });
      return;
    }

    const key = idempotencyKey || `buy_coins_${req.user!.userId}_${Date.now()}`;
    const existingTx = await prisma.financialTransaction.findUnique({ where: { idempotencyKey: key } });
    if (existingTx) {
      res.status(409).json({ error: 'Transação duplicada impedida pela chave de idempotência.' });
      return;
    }

    const grossAmountCents = coins * 10; // 1 Mystra Coin = R$ 0,10
    const wallet = await prisma.wallet.upsert({
      where: { userId: req.user!.userId },
      update: { coinBalance: { increment: coins } },
      create: { userId: req.user!.userId, coinBalance: coins },
    });

    const tx = await prisma.financialTransaction.create({
      data: {
        idempotencyKey: key,
        modality: 'GIFT',
        status: 'COMPLETED',
        buyerId: req.user!.userId,
        description: `Compra de Pacote: ${coins} Mystra Coins`,
        paymentMethod: paymentMethod || 'PIX',
        grossAmountCents,
        externalGatewayFeeCents: Math.round(grossAmountCents * 0.0099),
        platformCommissionCents: 0,
        creatorNetAmountCents: 0,
        appliedPercentageBps: 0,
      },
    });

    await prisma.ledgerEntry.create({
      data: {
        walletId: wallet.id,
        financialTransactionId: tx.id,
        entryType: 'COIN_PURCHASE',
        amountCents: grossAmountCents,
        coinDelta: coins,
        balanceAfterCents: wallet.availableBalanceCents,
        description: `Recarga confirmada de +${coins} Mystra Coins`,
      },
    });

    res.status(201).json({ wallet, transaction: tx });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Envio de Presente Virtual (em Live ou Vídeo) com cálculo automático de comissão e antifraude
app.post('/api/gifts/send', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { giftCode, receiverId, liveStreamId, postId, quantity = 1, idempotencyKey } = req.body;
    const senderId = req.user!.userId;
    const qty = Math.max(1, Number(quantity) || 1);

    if (!giftCode || !receiverId) {
      res.status(400).json({ error: 'Informe o presente e o destinatário.' });
      return;
    }

    if (senderId === receiverId) {
      res.status(400).json({ error: 'Antifraude: não é permitido enviar presentes virtuais para a própria conta.' });
      return;
    }

    const key = idempotencyKey || `gift_${senderId}_${receiverId}_${giftCode}_${Date.now()}`;
    const duplicate = await prisma.giftTransaction.findUnique({ where: { idempotencyKey: key } });
    if (duplicate) {
      res.status(409).json({ error: 'Transação de presente já processada (Idempotência garantida).' });
      return;
    }

    const gift = await prisma.virtualGift.findUnique({ where: { code: giftCode } });
    if (!gift || !gift.isActive) {
      res.status(404).json({ error: 'Presente virtual não encontrado.' });
      return;
    }

    const senderWallet = await prisma.wallet.findUnique({ where: { userId: senderId } });
    const totalCoins = gift.coinCost * qty;
    if (!senderWallet || senderWallet.coinBalance < totalCoins) {
      res.status(400).json({
        error: `Saldo insuficiente de Mystra Coins. Necessário: ${totalCoins} moedas, disponível: ${senderWallet?.coinBalance || 0}.`,
      });
      return;
    }

    const grossValueCents = gift.baseValueCents * qty;
    const commissionCalc = await calculateDynamicCommission({
      modality: 'GIFT',
      grossAmountCents: grossValueCents,
      paymentMethod: 'COINS',
      specificUserId: receiverId,
    });

    // Executa transação atômica ACID no banco de dados
    const result = await prisma.$transaction(async (tx) => {
      // 1. Debita moedas do remetente
      const updatedSenderWallet = await tx.wallet.update({
        where: { userId: senderId },
        data: { coinBalance: { decrement: totalCoins } },
      });

      // 2. Credita valor líquido no Saldo Disponível do Criador (ou Pendente conforme regra)
      const updatedReceiverWallet = await tx.wallet.upsert({
        where: { userId: receiverId },
        update: {
          availableBalanceCents: { increment: commissionCalc.creatorNetAmountCents },
          totalEarnedCents: { increment: commissionCalc.creatorNetAmountCents },
        },
        create: {
          userId: receiverId,
          coinBalance: 0,
          availableBalanceCents: commissionCalc.creatorNetAmountCents,
          totalEarnedCents: commissionCalc.creatorNetAmountCents,
        },
      });

      // 3. Registra Transação Financeira Centralizada
      const finTx = await tx.financialTransaction.create({
        data: {
          idempotencyKey: key,
          modality: 'GIFT',
          status: 'AVAILABLE',
          buyerId: senderId,
          beneficiaryId: receiverId,
          commissionRuleId: commissionCalc.ruleId,
          description: `Presente Virtual: ${qty}x ${gift.name} ${gift.iconEmoji}`,
          paymentMethod: 'COINS',
          grossAmountCents: commissionCalc.grossAmountCents,
          externalGatewayFeeCents: 0,
          platformCommissionCents: commissionCalc.platformCommissionCents,
          creatorNetAmountCents: commissionCalc.creatorNetAmountCents,
          appliedPercentageBps: commissionCalc.appliedPercentageBps,
          appliedFixedFeeCents: commissionCalc.appliedFixedFeeCents,
        },
      });

      // 4. Registra GiftTransaction
      const giftTx = await tx.giftTransaction.create({
        data: {
          idempotencyKey: key,
          giftId: gift.id,
          senderId,
          receiverId,
          liveStreamId: liveStreamId || null,
          postId: postId || null,
          quantity: qty,
          totalCoinsSpent: totalCoins,
          grossValueCents: commissionCalc.grossAmountCents,
          platformCommissionCents: commissionCalc.platformCommissionCents,
          creatorNetCents: commissionCalc.creatorNetAmountCents,
          financialTransactionId: finTx.id,
        },
      });

      // 5. Registra Extrato (Ledger) para Remetente e Criador
      await tx.ledgerEntry.create({
        data: {
          walletId: updatedSenderWallet.id,
          financialTransactionId: finTx.id,
          entryType: 'COIN_SPEND',
          coinDelta: -totalCoins,
          amountCents: -commissionCalc.grossAmountCents,
          balanceAfterCents: updatedSenderWallet.availableBalanceCents,
          description: `Enviou ${qty}x ${gift.name} ${gift.iconEmoji}`,
        },
      });

      await tx.ledgerEntry.create({
        data: {
          walletId: updatedReceiverWallet.id,
          financialTransactionId: finTx.id,
          entryType: 'RELEASE_TO_AVAILABLE',
          coinDelta: 0,
          amountCents: commissionCalc.creatorNetAmountCents,
          balanceAfterCents: updatedReceiverWallet.availableBalanceCents,
          description: `Recebeu ${qty}x ${gift.name} ${gift.iconEmoji} (Bruto: R$ ${(commissionCalc.grossAmountCents / 100).toFixed(2)} | Comissão MYSTRA: R$ ${(commissionCalc.platformCommissionCents / 100).toFixed(2)})`,
        },
      });

      // 6. Atualiza contadores na Live ou no Post
      if (liveStreamId) {
        await tx.liveStream.update({
          where: { id: liveStreamId },
          data: {
            totalGiftsCoins: { increment: totalCoins },
            totalRevenueCents: { increment: commissionCalc.grossAmountCents },
          },
        });

        const senderUser = await tx.user.findUnique({ where: { id: senderId } });
        const liveMsg = await tx.liveChatMessage.create({
          data: {
            liveStreamId,
            senderId,
            senderName: senderUser?.displayName || 'Apoiador',
            senderAvatar: senderUser?.avatarUrl,
            message: `Enviou ${qty}x ${gift.name} ${gift.iconEmoji}!`,
            giftName: gift.name,
            giftEmoji: gift.iconEmoji,
            isHighlighted: true,
          },
        });
        io.to(`live_${liveStreamId}`).emit('live:gift', { gift, giftTx, liveMsg });
      }

      if (postId) {
        await tx.post.update({
          where: { id: postId },
          data: { giftsTotalCoins: { increment: totalCoins } },
        });
      }

      await tx.notification.create({
        data: {
          userId: receiverId,
          type: 'GIFT_RECEIVED',
          title: `Você recebeu ${qty}x ${gift.name} ${gift.iconEmoji}!`,
          body: `Crédito líquido adicionado à sua carteira: R$ ${(commissionCalc.creatorNetAmountCents / 100).toFixed(2)}.`,
        },
      });

      return { giftTx, finTx, updatedSenderWallet, updatedReceiverWallet, commissionCalc };
    });

    res.status(201).json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 4. MARKETPLACE, SERVIÇOS (CONSULTAS/ORÁCULOS), ASSINATURAS E CARTEIRA PIX
// ============================================================================
// Marketplace aberto a todos os usuários cadastrados (exige conta ativa/login)
app.get('/api/marketplace/products', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { category, search } = req.query;
  const where: any = { isActive: true };
  if (category && category !== 'Todos') {
    where.category = String(category);
  }
  if (search) {
    where.OR = [
      { title: { contains: String(search) } },
      { description: { contains: String(search) } },
    ];
  }
  const products = await prisma.product.findMany({
    where,
    include: {
      seller: { select: { id: true, displayName: true, username: true, avatarUrl: true, isVerified: true } },
    },
    orderBy: { salesCount: 'desc' },
  });
  res.json({ products });
});

app.patch('/api/marketplace/products/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const productId = String(req.params.id);
    const existing = await prisma.product.findUnique({ where: { id: productId } });
    if (!existing) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    const isStaff = ['OWNER', 'ADMIN'].includes(req.user!.role);
    if (existing.sellerId !== req.user!.userId && !isStaff) {
      res.status(403).json({ error: 'Sem permissão para editar este item.' });
      return;
    }

    const { title, description, productType, category, tradition, priceCents, stockQuantity, isDigital, imageUrl, isActive } =
      req.body;
    const updated = await prisma.product.update({
      where: { id: productId },
      data: {
        title: title !== undefined ? String(title).trim() : existing.title,
        description: description !== undefined ? String(description) : existing.description,
        productType: productType ?? existing.productType,
        category: category ?? existing.category,
        tradition: tradition ?? existing.tradition,
        priceCents: priceCents !== undefined ? Math.max(100, Number(priceCents)) : existing.priceCents,
        stockQuantity: stockQuantity !== undefined ? Math.max(0, Number(stockQuantity)) : existing.stockQuantity,
        isDigital: isDigital !== undefined ? Boolean(isDigital) : existing.isDigital,
        imageUrl: imageUrl !== undefined ? imageUrl : existing.imageUrl,
        isActive: isActive !== undefined ? Boolean(isActive) : existing.isActive,
      },
    });
    if (isStaff) {
      await prisma.auditLog.create({
        data: {
          actorId: req.user!.userId,
          actorRole: req.user!.role,
          action: 'ADMIN_UPDATE_PRODUCT',
          entityType: 'Product',
          entityId: updated.id,
          newValue: JSON.stringify({ title: updated.title, priceCents: updated.priceCents, isActive: updated.isActive }),
        },
      });
    }
    res.json({ product: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/marketplace/products/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const productId = String(req.params.id);
    const existing = await prisma.product.findUnique({ where: { id: productId } });
    if (!existing) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    const isStaff = ['OWNER', 'ADMIN'].includes(req.user!.role);
    if (existing.sellerId !== req.user!.userId && !isStaff) {
      res.status(403).json({ error: 'Sem permissão para remover este item.' });
      return;
    }

    const ordersCount = await prisma.marketplaceOrder.count({ where: { productId } });
    if (ordersCount > 0) {
      const deactivated = await prisma.product.update({ where: { id: productId }, data: { isActive: false } });
      res.json({ removed: true, deactivated: true, product: deactivated });
      return;
    }
    await prisma.product.delete({ where: { id: productId } });
    res.json({ removed: true, deactivated: false });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/marketplace/products', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, productType, category, tradition, priceCents, stockQuantity, isDigital, imageUrl } =
      req.body;
    if (!title || !priceCents || Number(priceCents) <= 0) {
      res.status(400).json({ error: 'Informe título e preço válido em centavos.' });
      return;
    }

    const slug = `${String(title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;

    const product = await prisma.product.create({
      data: {
        sellerId: req.user!.userId,
        title: String(title).trim(),
        slug,
        description: description || 'Produto disponível no Marketplace MYSTRA.',
        productType: productType || 'ESOTERIC_ITEM',
        category: category || 'Produtos Esotéricos & Artesanato',
        tradition: tradition || 'Universal',
        priceCents: Number(priceCents),
        stockQuantity: Number(stockQuantity) || 10,
        isDigital: Boolean(isDigital),
        imageUrl:
          imageUrl ||
          'https://images.unsplash.com/photo-1602928321679-560bb453f190?w=600&auto=format&fit=crop&q=80',
      },
    });

    res.status(201).json({ product });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Compra no Marketplace com Cálculo Automático de Comissão por Modalidade
app.post('/api/marketplace/orders', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { productId, quantity = 1, paymentMethod = 'PIX', idempotencyKey } = req.body;
    const buyerId = req.user!.userId;
    const qty = Math.max(1, Number(quantity) || 1);

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || !product.isActive) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    if (product.stockQuantity < qty) {
      res.status(400).json({ error: 'Estoque insuficiente.' });
      return;
    }

    const modalityMap: Record<string, string> = {
      BOOK: 'BOOK_SALE',
      COURSE: 'COURSE',
      STUDY_MATERIAL: 'DIGITAL_PRODUCT',
    };
    const modality = modalityMap[product.productType] || 'PHYSICAL_PRODUCT';
    const grossAmountCents = product.priceCents * qty;

    const calc = await calculateDynamicCommission({
      modality,
      grossAmountCents,
      paymentMethod: paymentMethod as any,
      specificUserId: product.sellerId,
    });

    const key = idempotencyKey || `mkt_${product.id}_${buyerId}_${Date.now()}`;
    const result = await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: product.id },
        data: {
          stockQuantity: { decrement: qty },
          salesCount: { increment: qty },
        },
      });

      const finTx = await tx.financialTransaction.create({
        data: {
          idempotencyKey: key,
          modality,
          status: product.isDigital ? 'AVAILABLE' : 'ESCROW_HOLD',
          buyerId,
          beneficiaryId: product.sellerId,
          commissionRuleId: calc.ruleId,
          description: `Venda Marketplace (${qty}x): ${product.title}`,
          paymentMethod,
          grossAmountCents: calc.grossAmountCents,
          externalGatewayFeeCents: calc.externalGatewayFeeCents,
          platformCommissionCents: calc.platformCommissionCents,
          creatorNetAmountCents: calc.creatorNetAmountCents,
          appliedPercentageBps: calc.appliedPercentageBps,
          appliedFixedFeeCents: calc.appliedFixedFeeCents,
          releaseAvailableAt: new Date(Date.now() + calc.escrowDays * 86400000),
        },
      });

      const sellerWallet = await tx.wallet.upsert({
        where: { userId: product.sellerId },
        update: product.isDigital
          ? {
              availableBalanceCents: { increment: calc.creatorNetAmountCents },
              totalEarnedCents: { increment: calc.creatorNetAmountCents },
            }
          : {
              pendingBalanceCents: { increment: calc.creatorNetAmountCents },
              totalEarnedCents: { increment: calc.creatorNetAmountCents },
            },
        create: {
          userId: product.sellerId,
          availableBalanceCents: product.isDigital ? calc.creatorNetAmountCents : 0,
          pendingBalanceCents: product.isDigital ? 0 : calc.creatorNetAmountCents,
          totalEarnedCents: calc.creatorNetAmountCents,
        },
      });

      await tx.ledgerEntry.create({
        data: {
          walletId: sellerWallet.id,
          financialTransactionId: finTx.id,
          entryType: product.isDigital ? 'RELEASE_TO_AVAILABLE' : 'CREDIT_PENDING',
          amountCents: calc.creatorNetAmountCents,
          balanceAfterCents: sellerWallet.availableBalanceCents,
          description: `Venda: ${product.title} (Bruto: R$ ${(calc.grossAmountCents / 100).toFixed(2)} | Comissão MYSTRA: R$ ${(calc.platformCommissionCents / 100).toFixed(2)})`,
        },
      });

      const order = await tx.marketplaceOrder.create({
        data: {
          productId: product.id,
          buyerId,
          sellerId: product.sellerId,
          quantity: qty,
          totalPriceCents: calc.grossAmountCents,
          deliveryStatus: product.isDigital ? 'DIGITAL_UNLOCKED' : 'PROCESSING',
          trackingCode: product.isDigital ? 'ACESSO-IMEDIATO-MYSTRA' : `BR${Date.now().toString().slice(-9)}MY`,
          financialTransactionId: finTx.id,
        },
      });

      return { order, financialTransaction: finTx, commissionBreakdown: calc };
    });

    res.status(201).json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Serviços e Consultas Oraculares (Tarot, Búzios, Mapa Astral) — exige conta cadastrada
app.get('/api/services', requireAuth, async (_req: AuthenticatedRequest, res: Response) => {
  const services = await prisma.serviceOffering.findMany({
    where: { isActive: true },
    include: {
      host: { select: { id: true, displayName: true, username: true, avatarUrl: true, tradition: true, isVerified: true } },
    },
  });
  res.json({ services });
});

app.patch('/api/services/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const serviceId = String(req.params.id);
    const existing = await prisma.serviceOffering.findUnique({ where: { id: serviceId } });
    if (!existing) {
      res.status(404).json({ error: 'Consulta/serviço não encontrado.' });
      return;
    }
    const isStaff = ['OWNER', 'ADMIN'].includes(req.user!.role);
    if (existing.hostId !== req.user!.userId && !isStaff) {
      res.status(403).json({ error: 'Sem permissão para editar este serviço.' });
      return;
    }
    const { title, description, category, tradition, durationMinutes, priceCents, isActive } = req.body;
    const updated = await prisma.serviceOffering.update({
      where: { id: serviceId },
      data: {
        title: title !== undefined ? String(title).trim() : existing.title,
        description: description !== undefined ? String(description) : existing.description,
        category: category ?? existing.category,
        tradition: tradition ?? existing.tradition,
        durationMinutes: durationMinutes !== undefined ? Math.max(15, Number(durationMinutes)) : existing.durationMinutes,
        priceCents: priceCents !== undefined ? Math.max(100, Number(priceCents)) : existing.priceCents,
        isActive: isActive !== undefined ? Boolean(isActive) : existing.isActive,
      },
    });
    res.json({ service: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/services/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const serviceId = String(req.params.id);
    const existing = await prisma.serviceOffering.findUnique({ where: { id: serviceId } });
    if (!existing) {
      res.status(404).json({ error: 'Consulta/serviço não encontrado.' });
      return;
    }
    const isStaff = ['OWNER', 'ADMIN'].includes(req.user!.role);
    if (existing.hostId !== req.user!.userId && !isStaff) {
      res.status(403).json({ error: 'Sem permissão para remover este serviço.' });
      return;
    }
    const bookingsCount = await prisma.serviceBooking.count({ where: { serviceId } });
    if (bookingsCount > 0) {
      const deactivated = await prisma.serviceOffering.update({ where: { id: serviceId }, data: { isActive: false } });
      res.json({ removed: true, deactivated: true, service: deactivated });
      return;
    }
    await prisma.serviceOffering.delete({ where: { id: serviceId } });
    res.json({ removed: true, deactivated: false });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/services', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, category, tradition, durationMinutes, priceCents } = req.body;
    if (!title || !priceCents || Number(priceCents) <= 0) {
      res.status(400).json({ error: 'Informe título e valor válido em centavos.' });
      return;
    }
    const service = await prisma.serviceOffering.create({
      data: {
        hostId: req.user!.userId,
        title: String(title).trim(),
        description: description || 'Atendimento espiritual / oracular na plataforma MYSTRA.',
        category: category || 'Cartomancia & Oráculos',
        tradition: tradition || 'Universal',
        durationMinutes: Number(durationMinutes) || 60,
        priceCents: Number(priceCents),
      },
    });
    res.status(201).json({ service });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/marketplace/my-orders', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.userId;
  const [orders, bookings] = await Promise.all([
    prisma.marketplaceOrder.findMany({
      where: { OR: [{ buyerId: userId }, { sellerId: userId }] },
      include: {
        product: { select: { id: true, title: true, category: true, isDigital: true, imageUrl: true } },
        buyer: { select: { username: true, displayName: true } },
        seller: { select: { username: true, displayName: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.serviceBooking.findMany({
      where: { OR: [{ clientId: userId }, { hostId: userId }] },
      include: {
        service: { select: { title: true, category: true, durationMinutes: true } },
        client: { select: { username: true, displayName: true } },
        host: { select: { username: true, displayName: true } },
      },
      orderBy: { scheduledAt: 'desc' },
    }),
  ]);
  res.json({ orders, bookings });
});

// Clubes de Assinatura de Criadores (SUBSCRIPTION)
app.get('/api/subscriptions/plans', async (_req: Request, res: Response) => {
  const plans = await prisma.creatorSubscriptionPlan.findMany({
    where: { isActive: true },
    include: {
      creator: {
        select: { id: true, username: true, displayName: true, avatarUrl: true, tradition: true, isVerified: true },
      },
      _count: { select: { subscriptions: true } },
    },
    orderBy: { priceCents: 'asc' },
  });
  res.json({ plans });
});

app.post('/api/subscriptions/plans', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, description, priceCents, benefits } = req.body;
    if (!name || !priceCents || Number(priceCents) < 500) {
      res.status(400).json({ error: 'Informe nome do clube e mensalidade mínima de R$ 5,00 (500 centavos).' });
      return;
    }
    const plan = await prisma.creatorSubscriptionPlan.create({
      data: {
        creatorId: req.user!.userId,
        name: String(name).trim(),
        description: description || 'Clube exclusivo de seguidores na MYSTRA.',
        priceCents: Number(priceCents),
        benefitsJson: Array.isArray(benefits) ? JSON.stringify(benefits) : JSON.stringify(['Conteúdos exclusivos', 'Comunidade fechada']),
      },
    });
    res.status(201).json({ plan });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/subscriptions/subscribe', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { planId } = req.body;
    const plan = await prisma.creatorSubscriptionPlan.findUnique({ where: { id: String(planId) } });
    if (!plan || !plan.isActive) {
      res.status(404).json({ error: 'Plano de assinatura não encontrado.' });
      return;
    }

    const calc = await calculateDynamicCommission({
      modality: 'SUBSCRIPTION',
      grossAmountCents: plan.priceCents,
      paymentMethod: 'PIX',
      specificUserId: plan.creatorId,
    });

    const result = await prisma.$transaction(async (tx) => {
      const finTx = await tx.financialTransaction.create({
        data: {
          idempotencyKey: `sub_${plan.id}_${req.user!.userId}_${Date.now()}`,
          modality: 'SUBSCRIPTION',
          status: 'AVAILABLE',
          buyerId: req.user!.userId,
          beneficiaryId: plan.creatorId,
          commissionRuleId: calc.ruleId,
          description: `Assinatura Clube: ${plan.name}`,
          paymentMethod: 'PIX',
          grossAmountCents: calc.grossAmountCents,
          externalGatewayFeeCents: calc.externalGatewayFeeCents,
          platformCommissionCents: calc.platformCommissionCents,
          creatorNetAmountCents: calc.creatorNetAmountCents,
          appliedPercentageBps: calc.appliedPercentageBps,
          appliedFixedFeeCents: calc.appliedFixedFeeCents,
        },
      });

      const creatorWallet = await tx.wallet.upsert({
        where: { userId: plan.creatorId },
        update: {
          availableBalanceCents: { increment: calc.creatorNetAmountCents },
          totalEarnedCents: { increment: calc.creatorNetAmountCents },
        },
        create: {
          userId: plan.creatorId,
          availableBalanceCents: calc.creatorNetAmountCents,
          totalEarnedCents: calc.creatorNetAmountCents,
        },
      });

      await tx.ledgerEntry.create({
        data: {
          walletId: creatorWallet.id,
          financialTransactionId: finTx.id,
          entryType: 'RELEASE_TO_AVAILABLE',
          amountCents: calc.creatorNetAmountCents,
          balanceAfterCents: creatorWallet.availableBalanceCents,
          description: `Assinatura de seguidor (${plan.name}): +R$ ${(calc.creatorNetAmountCents / 100).toFixed(2)}`,
        },
      });

      const subscription = await tx.userSubscription.create({
        data: {
          planId: plan.id,
          subscriberId: req.user!.userId,
          status: 'ACTIVE',
          currentPeriodEnd: new Date(Date.now() + 86400000 * 30),
        },
      });

      return { subscription, financialTransaction: finTx, commissionBreakdown: calc };
    });

    res.status(201).json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/services/:id/book', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const service = await prisma.serviceOffering.findUnique({ where: { id: String(req.params.id) } });
    if (!service) {
      res.status(404).json({ error: 'Serviço não encontrado.' });
      return;
    }

    const calc = await calculateDynamicCommission({
      modality: 'CONSULTATION',
      grossAmountCents: service.priceCents,
      paymentMethod: 'PIX',
      specificUserId: service.hostId,
    });

    const finTx = await prisma.financialTransaction.create({
      data: {
        idempotencyKey: `consult_${service.id}_${req.user!.userId}_${Date.now()}`,
        modality: 'CONSULTATION',
        status: 'ESCROW_HOLD',
        buyerId: req.user!.userId,
        beneficiaryId: service.hostId,
        commissionRuleId: calc.ruleId,
        description: `Agendamento de Consulta: ${service.title}`,
        paymentMethod: 'PIX',
        grossAmountCents: calc.grossAmountCents,
        externalGatewayFeeCents: calc.externalGatewayFeeCents,
        platformCommissionCents: calc.platformCommissionCents,
        creatorNetAmountCents: calc.creatorNetAmountCents,
        appliedPercentageBps: calc.appliedPercentageBps,
        appliedFixedFeeCents: calc.appliedFixedFeeCents,
      },
    });

    await prisma.wallet.update({
      where: { userId: service.hostId },
      data: {
        pendingBalanceCents: { increment: calc.creatorNetAmountCents },
        totalEarnedCents: { increment: calc.creatorNetAmountCents },
      },
    });

    const booking = await prisma.serviceBooking.create({
      data: {
        serviceId: service.id,
        clientId: req.user!.userId,
        hostId: service.hostId,
        scheduledAt: req.body.scheduledAt ? new Date(req.body.scheduledAt) : new Date(Date.now() + 86400000 * 2),
        meetingRoomUrl: `https://mystra.app/sala-oracular/${crypto.randomBytes(6).toString('hex')}`,
        priceCents: service.priceCents,
        financialTransactionId: finTx.id,
      },
    });

    res.status(201).json({ booking, financialTransaction: finTx, commissionBreakdown: calc });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Carteira do Criador / Vendedor, Extrato e Solicitação de Saque via Pix
app.get('/api/wallet/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const wallet = await prisma.wallet.findUnique({
    where: { userId: req.user!.userId },
    include: {
      ledgerEntries: { orderBy: { createdAt: 'desc' }, take: 30 },
      payoutRequests: { orderBy: { requestedAt: 'desc' }, take: 20 },
    },
  });

  const transactions = await prisma.financialTransaction.findMany({
    where: {
      OR: [{ beneficiaryId: req.user!.userId }, { buyerId: req.user!.userId }],
    },
    orderBy: { createdAt: 'desc' },
    take: 30,
  });

  res.json({ wallet, transactions });
});

app.post('/api/wallet/payout', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { amountCents, pixKey, pixKeyType } = req.body;
    const requestedAmount = Number(amountCents);
    if (!requestedAmount || requestedAmount < 2000 || !Number.isInteger(requestedAmount)) {
      res.status(400).json({ error: 'O valor mínimo para saque via Pix é de R$ 20,00 (2000 centavos).' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    const wallet = await prisma.wallet.findUnique({ where: { userId: req.user!.userId } });

    if (!wallet || wallet.isFrozen) {
      res.status(403).json({ error: 'Carteira indisponível ou bloqueada preventivamente pela auditoria.' });
      return;
    }

    if (wallet.availableBalanceCents < requestedAmount) {
      res.status(400).json({
        error: `Saldo disponível insuficiente. Disponível: R$ ${(wallet.availableBalanceCents / 100).toFixed(2)}.`,
      });
      return;
    }

    const finalPixKey = pixKey || user?.pixKey;
    if (!finalPixKey) {
      res.status(400).json({ error: 'Cadastre ou informe uma Chave Pix titular válida para receber o repasse.' });
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          availableBalanceCents: { decrement: requestedAmount },
          totalWithdrawnCents: { increment: requestedAmount },
        },
      });

      const payout = await tx.payoutRequest.create({
        data: {
          walletId: wallet.id,
          userId: req.user!.userId,
          amountCents: requestedAmount,
          payoutFeeCents: 0,
          netPayoutCents: requestedAmount,
          pixKey: String(finalPixKey),
          pixKeyType: pixKeyType || user?.pixKeyType || 'CPF',
          status: 'REQUESTED',
        },
      });

      await tx.ledgerEntry.create({
        data: {
          walletId: wallet.id,
          entryType: 'DEBIT_PAYOUT',
          amountCents: -requestedAmount,
          balanceAfterCents: updatedWallet.availableBalanceCents,
          description: `Solicitação de Saque via Pix (${finalPixKey})`,
        },
      });

      return { payout, wallet: updatedWallet };
    });

    res.status(201).json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Estorno / Reembolso (Seção 9 & 18)
app.post(
  '/api/finance/transactions/:id/refund',
  requireAuth,
  requireRoles(['OWNER', 'ADMIN', 'FINANCE']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const txId = String(req.params.id);
      const finTx = await prisma.financialTransaction.findUnique({ where: { id: txId } });
      if (!finTx) {
        res.status(404).json({ error: 'Transação não encontrada.' });
        return;
      }
      if (finTx.status === 'REFUNDED' || finTx.status === 'CHARGEBACK') {
        res.status(400).json({ error: 'Transação já foi estornada anteriormente.' });
        return;
      }

      const result = await prisma.$transaction(async (tx) => {
        const updatedTx = await tx.financialTransaction.update({
          where: { id: finTx.id },
          data: {
            status: 'REFUNDED',
            fraudNotes: req.body.reason || 'Reembolso processado pela administração financeira.',
          },
        });

        if (finTx.beneficiaryId && finTx.creatorNetAmountCents > 0) {
          const beneficiaryWallet = await tx.wallet.findUnique({ where: { userId: finTx.beneficiaryId } });
          if (beneficiaryWallet) {
            const deductFromPending = finTx.status === 'ESCROW_HOLD';
            await tx.wallet.update({
              where: { id: beneficiaryWallet.id },
              data: deductFromPending
                ? {
                    pendingBalanceCents: {
                      decrement: Math.min(beneficiaryWallet.pendingBalanceCents, finTx.creatorNetAmountCents),
                    },
                  }
                : {
                    availableBalanceCents: {
                      decrement: Math.min(beneficiaryWallet.availableBalanceCents, finTx.creatorNetAmountCents),
                    },
                  },
            });

            await tx.ledgerEntry.create({
              data: {
                walletId: beneficiaryWallet.id,
                financialTransactionId: finTx.id,
                entryType: 'REFUND_DEDUCTION',
                amountCents: -finTx.creatorNetAmountCents,
                description: `Estorno/Reembolso da transação: ${finTx.description}`,
              },
            });
          }
        }

        await tx.auditLog.create({
          data: {
            actorId: req.user!.userId,
            actorRole: req.user!.role,
            action: 'REFUND_TRANSACTION',
            entityType: 'FinancialTransaction',
            entityId: finTx.id,
            oldValue: JSON.stringify({ status: finTx.status }),
            newValue: JSON.stringify({ status: 'REFUNDED', reason: req.body.reason }),
          },
        });

        return updatedTx;
      });

      res.json({ transaction: result });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

// ============================================================================
// 5. COMUNICAÇÃO (MENSAGENS PRIVADAS, NOTIFICAÇÕES, DENÚNCIAS E BLOQUEIOS)
// ============================================================================
app.get('/api/messages', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.userId;
  const messages = await prisma.directMessage.findMany({
    where: { OR: [{ senderId: userId }, { receiverId: userId }] },
    include: {
      sender: { select: { id: true, displayName: true, username: true, avatarUrl: true, tradition: true } },
      receiver: { select: { id: true, displayName: true, username: true, avatarUrl: true, tradition: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ messages });
});

app.post('/api/messages', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { receiverId, content } = req.body;
    if (!receiverId || !content || String(content).trim().length === 0) {
      res.status(400).json({ error: 'Destinatário e mensagem são obrigatórios.' });
      return;
    }

    // Verifica se há bloqueio entre os usuários
    const block = await prisma.userBlock.findFirst({
      where: {
        OR: [
          { blockerId: receiverId, blockedId: req.user!.userId },
          { blockerId: req.user!.userId, blockedId: receiverId },
        ],
      },
    });
    if (block) {
      res.status(403).json({ error: 'Não é possível enviar mensagens para este usuário devido a um bloqueio ativo.' });
      return;
    }

    const msg = await prisma.directMessage.create({
      data: {
        senderId: req.user!.userId,
        receiverId,
        content: String(content).trim(),
      },
      include: {
        sender: { select: { id: true, displayName: true, username: true, avatarUrl: true } },
        receiver: { select: { id: true, displayName: true, username: true, avatarUrl: true } },
      },
    });

    res.status(201).json({ message: msg });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/notifications', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.user!.userId },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ notifications });
});

app.patch('/api/notifications/read-all', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const result = await prisma.notification.updateMany({
    where: { userId: req.user!.userId, isRead: false },
    data: { isRead: true },
  });
  res.json({ markedCount: result.count });
});

app.post('/api/reports', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { targetType, targetId, reportedUserId, reasonCategory, description } = req.body;
    if (!targetType || !targetId || !reasonCategory || !description) {
      res.status(400).json({ error: 'Preencha todos os dados da denúncia.' });
      return;
    }

    const report = await prisma.moderationReport.create({
      data: {
        reporterId: req.user!.userId,
        reportedUserId: reportedUserId || null,
        targetType,
        targetId,
        reasonCategory,
        description: String(description).trim(),
      },
    });

    res.status(201).json({ report });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 6. PAINEL ADMINISTRATIVO MASTER (PROPRIETÁRIO, FINANCEIRO, MODERAÇÃO, AUDITORIA)
// ============================================================================
app.get(
  '/api/admin/dashboard',
  requireAuth,
  requireRoles(['OWNER', 'ADMIN', 'FINANCE', 'MODERATOR']),
  async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const now = Date.now();
      const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
      const sixtyDaysAgo = new Date(now - 60 * 24 * 60 * 60 * 1000);

      const [
        totalUsers,
        activeUsersMonthly,
        totalCreators,
        totalPosts,
        activeLives,
        totalProducts,
        openReports,
        commissionRules,
        transactions,
        recentRevAgg,
        previousRevAgg,
        payouts,
        wallets,
        auditLogs,
        adCampaigns,
        usersList,
      ] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { status: 'ACTIVE' } }),
        prisma.user.count({ where: { isCreator: true } }),
        prisma.post.count(),
        prisma.liveStream.findMany({ where: { status: 'LIVE' } }),
        prisma.product.count(),
        prisma.moderationReport.findMany({
          include: { reporter: { select: { username: true, displayName: true } } },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.commissionRule.findMany({ orderBy: { modality: 'asc' } }),
        prisma.financialTransaction.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
        prisma.financialTransaction.aggregate({
          where: { createdAt: { gte: thirtyDaysAgo }, status: { notIn: ['REFUNDED', 'FAILED'] } },
          _sum: { platformCommissionCents: true },
        }),
        prisma.financialTransaction.aggregate({
          where: {
            createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo },
            status: { notIn: ['REFUNDED', 'FAILED'] },
          },
          _sum: { platformCommissionCents: true },
        }),
        prisma.payoutRequest.findMany({ orderBy: { requestedAt: 'desc' } }),
        prisma.wallet.findMany(),
        prisma.auditLog.findMany({
          include: { actor: { select: { username: true, displayName: true } } },
          orderBy: { createdAt: 'desc' },
          take: 30,
        }),
        prisma.adCampaign.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.user.findMany({
          select: {
            id: true,
            email: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            tradition: true,
            city: true,
            state: true,
            role: true,
            status: true,
            isCreator: true,
            isVerified: true,
            kycStatus: true,
            isDemoData: true,
            createdAt: true,
            wallet: {
              select: {
                coinBalance: true,
                availableBalanceCents: true,
                pendingBalanceCents: true,
                totalEarnedCents: true,
              },
            },
            _count: {
              select: { posts: true, followers: true },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 200,
        }),
      ]);

      const postsAgg = await prisma.post.aggregate({ _sum: { viewsCount: true } });
      const totalViews = postsAgg._sum.viewsCount || 0;
      const simultaneousLiveAudience = activeLives.reduce((acc, l) => acc + l.viewerCountCurrent, 0);

      // Consolidação financeira estrita: Receita Própria da MYSTRA vs. Valores de Terceiros
      let grossVolumeCents = 0;
      let mystraNetRevenueCents = 0;
      let gatewayFeesCents = 0;
      let creatorsTotalShareCents = 0;

      for (const tx of transactions) {
        if (tx.status !== 'REFUNDED' && tx.status !== 'FAILED') {
          grossVolumeCents += tx.grossAmountCents;
          mystraNetRevenueCents += tx.platformCommissionCents;
          gatewayFeesCents += tx.externalGatewayFeeCents;
          creatorsTotalShareCents += tx.creatorNetAmountCents;
        }
      }

      const totalCreatorPendingCents = wallets.reduce((acc, w) => acc + w.pendingBalanceCents, 0);
      const totalCreatorAvailableCents = wallets.reduce((acc, w) => acc + w.availableBalanceCents, 0);
      const pendingPayoutsCents = payouts
        .filter((p) => p.status === 'REQUESTED' || p.status === 'UNDER_REVIEW')
        .reduce((acc, p) => acc + p.amountCents, 0);

      const recentNetCents = recentRevAgg._sum.platformCommissionCents || 0;
      const previousNetCents = previousRevAgg._sum.platformCommissionCents || 0;
      const monthlyGrowthPercent =
        previousNetCents > 0
          ? Number((((recentNetCents - previousNetCents) / previousNetCents) * 100).toFixed(1))
          : recentNetCents > 0
            ? 100
            : 0;

      res.json({
        kpis: {
          totalUsers,
          totalCreators,
          activeUsersMonthly,
          totalPosts,
          totalViews,
          activeLivesCount: activeLives.length,
          simultaneousLiveAudience,
          totalProducts,
          grossVolumeCents,
          mystraNetRevenueCents,
          gatewayFeesCents,
          creatorsTotalShareCents,
          totalCreatorPendingCents,
          totalCreatorAvailableCents,
          pendingPayoutsCents,
          monthlyGrowthPercent,
        },
        commissionRules,
        recentTransactions: transactions,
        payoutRequests: payouts,
        moderationReports: openReports,
        auditLogs,
        adCampaigns,
        users: usersList,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Gerenciar Usuário (Suspender/Reativar ou Aprovar Verificação/Monetização)
app.patch(
  '/api/admin/users/:id/manage',
  requireAuth,
  requireRoles(['OWNER', 'ADMIN']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const targetId = String(req.params.id);
      const { status, isVerified, kycStatus } = req.body;
      const existing = await prisma.user.findUnique({ where: { id: targetId } });
      if (!existing) {
        res.status(404).json({ error: 'Usuário não encontrado.' });
        return;
      }

      const updated = await prisma.user.update({
        where: { id: targetId },
        data: {
          status: status ?? existing.status,
          isVerified: isVerified !== undefined ? Boolean(isVerified) : existing.isVerified,
          kycStatus: kycStatus ?? existing.kycStatus,
        },
      });

      await prisma.auditLog.create({
        data: {
          actorId: req.user!.userId,
          actorRole: req.user!.role,
          action: 'ADMIN_MANAGE_USER',
          entityType: 'User',
          entityId: updated.id,
          oldValue: JSON.stringify({
            status: existing.status,
            isVerified: existing.isVerified,
            kycStatus: existing.kycStatus,
          }),
          newValue: JSON.stringify({
            status: updated.status,
            isVerified: updated.isVerified,
            kycStatus: updated.kycStatus,
          }),
        },
      });

      res.json({ user: updated });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Aplicar uma porcentagem única em todas as vendas do Marketplace (Produtos físicos, digitais, livros, cursos e consultas)
app.put(
  '/api/admin/commission-rules/marketplace-bulk',
  requireAuth,
  requireRoles(['OWNER', 'ADMIN']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { percentageBps } = req.body;
      const bps = Number(percentageBps);
      if (!Number.isFinite(bps) || bps < 0 || bps > 9500) {
        res.status(400).json({ error: 'Informe uma porcentagem válida entre 0% e 95%.' });
        return;
      }

      const targetModalities = ['PHYSICAL_PRODUCT', 'DIGITAL_PRODUCT', 'BOOK_SALE', 'COURSE', 'CONSULTATION'];
      const updated = await prisma.commissionRule.updateMany({
        where: { modality: { in: targetModalities }, isActive: true },
        data: { percentageBps: bps, updatedByAdminId: req.user!.userId },
      });

      await prisma.auditLog.create({
        data: {
          actorId: req.user!.userId,
          actorRole: req.user!.role,
          action: 'BULK_UPDATE_MARKETPLACE_COMMISSION',
          entityType: 'CommissionRule',
          entityId: 'MARKETPLACE_ALL',
          newValue: JSON.stringify({ percentageBps: bps, updatedCount: updated.count }),
        },
      });

      const rules = await prisma.commissionRule.findMany({ orderBy: { modality: 'asc' } });
      res.json({ updatedCount: updated.count, percentageBps: bps, rules });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Atualizar Regra de Comissão Dinamicamente (Sem fixar 16% e sem mexer no código-fonte)
app.put(
  '/api/admin/commission-rules/:id',
  requireAuth,
  requireRoles(['OWNER', 'ADMIN', 'FINANCE']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const ruleId = String(req.params.id);
      const { percentageBps, fixedFeeCents, escrowDays, name, isActive } = req.body;

      const existing = await prisma.commissionRule.findUnique({ where: { id: ruleId } });
      if (!existing) {
        res.status(404).json({ error: 'Regra de comissão não encontrada.' });
        return;
      }

      const newBps = percentageBps !== undefined ? Number(percentageBps) : existing.percentageBps;
      if (newBps < 0 || newBps > 10000) {
        res.status(400).json({ error: 'A comissão percentual deve estar entre 0% (0 bps) e 100% (10000 bps).' });
        return;
      }

      const updated = await prisma.commissionRule.update({
        where: { id: ruleId },
        data: {
          name: name ?? existing.name,
          percentageBps: newBps,
          fixedFeeCents: fixedFeeCents !== undefined ? Number(fixedFeeCents) : existing.fixedFeeCents,
          escrowDays: escrowDays !== undefined ? Number(escrowDays) : existing.escrowDays,
          isActive: isActive !== undefined ? Boolean(isActive) : existing.isActive,
          updatedByAdminId: req.user!.userId,
        },
      });

      await prisma.auditLog.create({
        data: {
          actorId: req.user!.userId,
          actorRole: req.user!.role,
          action: 'UPDATE_COMMISSION_RULE',
          entityType: 'CommissionRule',
          entityId: updated.id,
          oldValue: JSON.stringify({
            modality: existing.modality,
            percentageBps: existing.percentageBps,
            fixedFeeCents: existing.fixedFeeCents,
          }),
          newValue: JSON.stringify({
            modality: updated.modality,
            percentageBps: updated.percentageBps,
            fixedFeeCents: updated.fixedFeeCents,
          }),
        },
      });

      res.json({ rule: updated });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Criar nova regra de comissão (por modalidade, categoria, vendedor ou campanha)
app.post(
  '/api/admin/commission-rules',
  requireAuth,
  requireRoles(['OWNER', 'ADMIN']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { name, modality, percentageBps, fixedFeeCents, escrowDays, categorySlug, specificUserId, campaignCode } =
        req.body;
      if (!name || !modality || percentageBps === undefined) {
        res.status(400).json({ error: 'Informe nome, modalidade e percentual em bps.' });
        return;
      }

      const rule = await prisma.commissionRule.create({
        data: {
          name,
          modality,
          percentageBps: Number(percentageBps),
          fixedFeeCents: Number(fixedFeeCents) || 0,
          escrowDays: Number(escrowDays) || 7,
          categorySlug: categorySlug || null,
          specificUserId: specificUserId || null,
          campaignCode: campaignCode || null,
          updatedByAdminId: req.user!.userId,
        },
      });

      await prisma.auditLog.create({
        data: {
          actorId: req.user!.userId,
          actorRole: req.user!.role,
          action: 'CREATE_COMMISSION_RULE',
          entityType: 'CommissionRule',
          entityId: rule.id,
          newValue: JSON.stringify(rule),
        },
      });

      res.status(201).json({ rule });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Listagem Paginada de Usuários no Admin (Contas Reais primeiro + busca + filtros)
app.get(
  '/api/admin/users',
  requireAuth,
  requireRoles(['OWNER', 'ADMIN', 'FINANCE', 'MODERATOR']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
      const origin = String(req.query.origin || 'all');
      const search = String(req.query.search || '').trim().toLowerCase();

      const allUsers = await prisma.user.findMany({
        select: {
          id: true,
          email: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          tradition: true,
          city: true,
          state: true,
          role: true,
          status: true,
          isCreator: true,
          isVerified: true,
          kycStatus: true,
          isDemoData: true,
          createdAt: true,
          wallet: {
            select: {
              coinBalance: true,
              availableBalanceCents: true,
              pendingBalanceCents: true,
              totalEarnedCents: true,
            },
          },
          _count: { select: { posts: true, followers: true } },
        },
        orderBy: [{ isDemoData: 'asc' }, { createdAt: 'desc' }],
      });

      const realCount = allUsers.filter((u) => !u.isDemoData).length;
      const demoCount = allUsers.filter((u) => u.isDemoData).length;

      const filtered = allUsers.filter((u) => {
        if (origin === 'real' && u.isDemoData) return false;
        if (origin === 'demo' && !u.isDemoData) return false;
        if (!search) return true;
        return (
          u.displayName.toLowerCase().includes(search) ||
          u.username.toLowerCase().includes(search) ||
          u.email.toLowerCase().includes(search) ||
          (u.tradition || '').toLowerCase().includes(search)
        );
      });

      const totalCount = filtered.length;
      const totalPages = Math.max(1, Math.ceil(totalCount / limit));
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * limit;
      const users = filtered.slice(start, start + limit);

      res.json({ users, totalCount, realCount, demoCount, page: safePage, limit, totalPages });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

// CRUD Administrativo de Presentes Virtuais (Criar, Editar, Desativar/Remover)
app.get(
  '/api/admin/gifts',
  requireAuth,
  requireRoles(['OWNER', 'ADMIN']),
  async (_req: AuthenticatedRequest, res: Response) => {
    const gifts = await prisma.virtualGift.findMany({ orderBy: [{ coinCost: 'asc' }, { name: 'asc' }] });
    res.json({ gifts });
  }
);

app.post(
  '/api/admin/gifts',
  requireAuth,
  requireRoles(['OWNER', 'ADMIN']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { code, name, iconEmoji, coinCost, baseValueCents, traditionCategory, animationType, description } = req.body;
      if (!name || !iconEmoji || !coinCost || Number(coinCost) <= 0) {
        res.status(400).json({ error: 'Informe nome, emoji e custo em moedas positivo.' });
        return;
      }
      const cleanCode =
        (code ? String(code) : String(name))
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '') + `_${Date.now().toString().slice(-3)}`;

      const cost = Math.round(Number(coinCost));
      const valueCents = baseValueCents ? Math.round(Number(baseValueCents)) : cost * 10;

      const gift = await prisma.virtualGift.create({
        data: {
          code: cleanCode,
          name: String(name).trim(),
          iconEmoji: String(iconEmoji).trim(),
          coinCost: cost,
          baseValueCents: valueCents,
          traditionCategory: traditionCategory || 'Universal',
          animationType: animationType || 'GOLDEN_BURST',
          description: description || null,
          isActive: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          actorId: req.user!.userId,
          actorRole: req.user!.role,
          action: 'ADMIN_CREATE_GIFT',
          entityType: 'VirtualGift',
          entityId: gift.id,
          newValue: JSON.stringify(gift),
        },
      });

      res.status(201).json({ gift });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

app.patch(
  '/api/admin/gifts/:id',
  requireAuth,
  requireRoles(['OWNER', 'ADMIN']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const giftId = String(req.params.id);
      const existing = await prisma.virtualGift.findUnique({ where: { id: giftId } });
      if (!existing) {
        res.status(404).json({ error: 'Presente não encontrado.' });
        return;
      }
      const { name, iconEmoji, coinCost, baseValueCents, traditionCategory, animationType, description, isActive } = req.body;
      const cost = coinCost !== undefined ? Math.max(1, Math.round(Number(coinCost))) : existing.coinCost;
      const valueCents =
        baseValueCents !== undefined
          ? Math.max(10, Math.round(Number(baseValueCents)))
          : coinCost !== undefined
            ? cost * 10
            : existing.baseValueCents;

      const updated = await prisma.virtualGift.update({
        where: { id: giftId },
        data: {
          name: name !== undefined ? String(name).trim() : existing.name,
          iconEmoji: iconEmoji !== undefined ? String(iconEmoji).trim() : existing.iconEmoji,
          coinCost: cost,
          baseValueCents: valueCents,
          traditionCategory: traditionCategory ?? existing.traditionCategory,
          animationType: animationType ?? existing.animationType,
          description: description !== undefined ? description : existing.description,
          isActive: isActive !== undefined ? Boolean(isActive) : existing.isActive,
        },
      });

      await prisma.auditLog.create({
        data: {
          actorId: req.user!.userId,
          actorRole: req.user!.role,
          action: 'ADMIN_UPDATE_GIFT',
          entityType: 'VirtualGift',
          entityId: updated.id,
          newValue: JSON.stringify(updated),
        },
      });

      res.json({ gift: updated });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

app.delete(
  '/api/admin/gifts/:id',
  requireAuth,
  requireRoles(['OWNER', 'ADMIN']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const giftId = String(req.params.id);
      const existing = await prisma.virtualGift.findUnique({ where: { id: giftId } });
      if (!existing) {
        res.status(404).json({ error: 'Presente não encontrado.' });
        return;
      }
      const usageCount = await prisma.giftTransaction.count({ where: { giftId } });
      if (usageCount > 0) {
        const deactivated = await prisma.virtualGift.update({ where: { id: giftId }, data: { isActive: false } });
        res.json({ removed: true, deactivated: true, gift: deactivated });
        return;
      }
      await prisma.virtualGift.delete({ where: { id: giftId } });
      res.json({ removed: true, deactivated: false });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Catálogo Administrativo Completo (Produtos + Consultas ativos e inativos)
app.get(
  '/api/admin/catalog',
  requireAuth,
  requireRoles(['OWNER', 'ADMIN']),
  async (_req: AuthenticatedRequest, res: Response) => {
    const [products, services] = await Promise.all([
      prisma.product.findMany({
        include: { seller: { select: { id: true, username: true, displayName: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.serviceOffering.findMany({
        include: { host: { select: { id: true, username: true, displayName: true } } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    res.json({ products, services });
  }
);

// Aprovar ou Rejeitar Solicitação de Saque via Pix
app.post(
  '/api/admin/payouts/:id/process',
  requireAuth,
  requireRoles(['OWNER', 'ADMIN', 'FINANCE']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { action, rejectionReason } = req.body; // APPROVE ou REJECT
      const payout = await prisma.payoutRequest.findUnique({ where: { id: String(req.params.id) } });
      if (!payout) {
        res.status(404).json({ error: 'Solicitação de saque não encontrada.' });
        return;
      }

      if (action === 'APPROVE') {
        const updated = await prisma.payoutRequest.update({
          where: { id: payout.id },
          data: {
            status: 'PAID',
            externalTransferId: `PIX-E2E-${crypto.randomBytes(8).toString('hex').toUpperCase()}`,
            reviewedByAdminId: req.user!.userId,
            processedAt: new Date(),
          },
        });

        await prisma.notification.create({
          data: {
            userId: payout.userId,
            type: 'PIX_RECEIVED',
            title: 'Repasse Pix Enviado com Sucesso!',
            body: `Seu saque de R$ ${(payout.netPayoutCents / 100).toFixed(2)} foi transferido para a chave Pix ${payout.pixKey}.`,
          },
        });

        await prisma.auditLog.create({
          data: {
            actorId: req.user!.userId,
            actorRole: req.user!.role,
            action: 'APPROVE_PIX_PAYOUT',
            entityType: 'PayoutRequest',
            entityId: payout.id,
            newValue: JSON.stringify({ status: 'PAID', amountCents: payout.netPayoutCents }),
          },
        });

        res.json({ payout: updated });
      } else {
        // Devolve o saldo para a carteira do criador se o saque for rejeitado
        await prisma.wallet.update({
          where: { id: payout.walletId },
          data: {
            availableBalanceCents: { increment: payout.amountCents },
            totalWithdrawnCents: { decrement: payout.amountCents },
          },
        });

        const updated = await prisma.payoutRequest.update({
          where: { id: payout.id },
          data: {
            status: 'REJECTED',
            rejectionReason: rejectionReason || 'Chave Pix divergente da titularidade KYC.',
            reviewedByAdminId: req.user!.userId,
            processedAt: new Date(),
          },
        });

        res.json({ payout: updated });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Moderar Denúncia com Justificativa Obrigatória
app.post(
  '/api/admin/reports/:id/moderate',
  requireAuth,
  requireRoles(['OWNER', 'ADMIN', 'MODERATOR']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { status, decisionNotes } = req.body;
      if (!decisionNotes) {
        res.status(400).json({ error: 'A justificativa humana da decisão de moderação é obrigatória.' });
        return;
      }

      const updated = await prisma.moderationReport.update({
        where: { id: String(req.params.id) },
        data: {
          status: status || 'ACTION_TAKEN',
          moderatorId: req.user!.userId,
          decisionNotes: String(decisionNotes).trim(),
          resolvedAt: new Date(),
        },
      });

      await prisma.auditLog.create({
        data: {
          actorId: req.user!.userId,
          actorRole: req.user!.role,
          action: 'MODERATE_REPORT',
          entityType: 'ModerationReport',
          entityId: updated.id,
          newValue: JSON.stringify({ status: updated.status, decisionNotes }),
        },
      });

      res.json({ report: updated });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

// WebSockets para MYSTRA LIVE e Chat em Tempo Real
io.on('connection', (socket) => {
  socket.on('live:join', (liveStreamId: string) => {
    socket.join(`live_${liveStreamId}`);
  });
});

const PORT = Number(process.env.PORT) || 4000;
if (require.main === module) {
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`🔮 Servidor Backend Unificado MYSTRA rodando na porta ${PORT}`);
  });
}
