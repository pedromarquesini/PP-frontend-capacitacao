import type { CommentDTO, PostComment } from "@/types/comment";
import type { Post, PostDTO } from "@/types/post";
import type { PublicProfileDTO, UserProfile } from "@/types/user";

/**
 * Mappers isolam o contrato da API (nomes em português, snake_case...) do
 * restante da aplicação. Se o backend mudar, só este arquivo muda.
 */
export function toPost(dto: PostDTO): Post {
  return {
    id: dto.id,
    authorId: dto.userId,
    caption: dto.description ?? "",
    imageUrl: dto.imageUrl,
    createdAt: dto.createdAt,
  };
}

/** O comentário só traz o id do autor; o perfil vem de outra rota. */
export function toPostComment(dto: CommentDTO, author?: UserProfile): PostComment {
  return {
    id: dto.id,
    authorId: dto.userId,
    author: author ? { name: author.displayName, avatarUrl: author.avatarUrl } : null,
    text: dto.text,
    createdAt: dto.createdAt,
  };
}

export function toUserProfile(dto: PublicProfileDTO): UserProfile {
  return {
    userId: dto.userId,
    username: dto.username,
    displayName: dto.displayName?.trim() || null,
    bio: dto.bio || null,
    avatarUrl: dto.avatarUrl || null,
  };
}
