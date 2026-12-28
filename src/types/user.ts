/** Schema `PublicProfile` do Swagger (GET /user-info/:id e GET /profiles). */
export type PublicProfileDTO = {
  userId: string;
  username: string;
  displayName: string | null;
  bio: string | null;
  /** URL assinada do R2: expira em 15 minutos, não guarde em cache. */
  avatarUrl: string | null;
};

/** Perfil usado pela interface. */
export type UserProfile = {
  userId: string;
  username: string;
  displayName: string | null;
  bio: string | null;
  avatarUrl: string | null;
};
