import NextAuth from 'next-auth';
import Keycloak from 'next-auth/providers/keycloak';
import Credentials from 'next-auth/providers/credentials';
import { findOrCreateDosenForAuth, getDosenByEmail, getDosenByNik } from '@/lib/db';

// Passwordless login for local testing ONLY. Requires BOTH `next dev`
// (NODE_ENV=development) and AUTH_DEV_LOGIN=true in .env.local.
// `next build` / `next start` always set NODE_ENV=production, so this can
// never be enabled in a production build.
const devLoginEnabled =
  process.env.NODE_ENV === 'development' && process.env.AUTH_DEV_LOGIN === 'true';

const devCredentialsProvider = Credentials({
  id: 'credentials',
  name: 'Dev Login (localhost)',
  credentials: {
    nik: { label: 'NIK atau Email Dosen', type: 'text' },
  },
  async authorize(credentials) {
    if (!credentials?.nik) return null;
    const identifier = String(credentials.nik).trim();

    // Only existing dosen records — no auto-creation.
    const dosen = (await getDosenByEmail(identifier)) || (await getDosenByNik(identifier));
    if (!dosen) return null;

    const roles = dosen.roles && dosen.roles.length > 0 ? dosen.roles : ['DOSEN'];
    const primaryRole = roles.includes('ADMIN')
      ? 'ADMIN'
      : roles.includes('KAPRODI')
      ? 'KAPRODI'
      : roles.includes('MONEV')
      ? 'MONEV'
      : 'DOSEN';

    return {
      id: dosen.id,
      name: dosen.nama,
      email: dosen.email || `${dosen.nik}@ukwms.ac.id`,
      dosen_id: dosen.id,
      nik: dosen.nik,
      prodi_id: dosen.prodi_id,
      prodi_nama: dosen.prodi_nama,
      role: primaryRole,
      roles,
    };
  },
});

export const { handlers, signIn, signOut, auth } = NextAuth({
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || 'monev-secret-key-fallback-for-dev-32chars',
  trustHost: true,
  providers: [
    Keycloak({
      clientId: process.env.AUTH_KEYCLOAK_ID,
      clientSecret: process.env.AUTH_KEYCLOAK_SECRET,
      issuer: process.env.AUTH_KEYCLOAK_ISSUER,
    }),
    ...(devLoginEnabled ? [devCredentialsProvider] : []),
  ],
  callbacks: {
    async jwt({ token, user, profile, account }) {
      if (user) {
        token.dosen_id = (user as any).dosen_id;
        token.nik = (user as any).nik;
        token.prodi_id = (user as any).prodi_id;
        token.prodi_nama = (user as any).prodi_nama;
        token.role = (user as any).role || 'DOSEN';
        token.roles = (user as any).roles || [(user as any).role || 'DOSEN'];
      }

      // If logging in via Keycloak provider, link to database Dosen record
      if (account?.provider === 'keycloak' && (profile || token.email)) {
        const email = token.email || (profile as any)?.email;
        const preferredUsername = (profile as any)?.preferred_username;
        const nikAttr = (profile as any)?.nik || (profile as any)?.attributes?.nik?.[0];
        const fullName = (profile as any)?.name || token.name;

        const dosen = await findOrCreateDosenForAuth({
          email,
          username: preferredUsername,
          nik: nikAttr,
          name: fullName,
        });

        if (dosen) {
          token.dosen_id = dosen.id;
          token.nik = dosen.nik;
          token.prodi_id = dosen.prodi_id;
          token.prodi_nama = dosen.prodi_nama;
          token.name = dosen.nama;
          token.email = dosen.email || email;
          
          const realmRoles = (profile as any)?.realm_access?.roles || [];
          const dbRoles = dosen.roles || ['DOSEN'];
          const mergedRoles = new Set<string>(dbRoles);
          if (realmRoles.includes('admin')) mergedRoles.add('ADMIN');
          if (realmRoles.includes('kaprodi')) mergedRoles.add('KAPRODI');
          if (realmRoles.includes('monev')) mergedRoles.add('MONEV');

          const roleList = Array.from(mergedRoles);
          token.roles = roleList;
          token.role = roleList.includes('ADMIN')
            ? 'ADMIN'
            : roleList.includes('KAPRODI')
            ? 'KAPRODI'
            : roleList.includes('MONEV')
            ? 'MONEV'
            : 'DOSEN';
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub || (token.dosen_id as string);
        session.user.dosen_id = token.dosen_id as string;
        session.user.nik = token.nik as string;
        session.user.prodi_id = token.prodi_id as string;
        session.user.prodi_nama = token.prodi_nama as string;
        session.user.role = (token.role as any) || 'DOSEN';
        session.user.roles = (token.roles as string[]) || [(token.role as string) || 'DOSEN'];
        if (token.name) session.user.name = token.name;
        if (token.email) session.user.email = token.email;
      }
      return session;
    },
  },
  pages: {
    signIn: '/auth/signin',
  },
  session: {
    strategy: 'jwt',
  },
});
