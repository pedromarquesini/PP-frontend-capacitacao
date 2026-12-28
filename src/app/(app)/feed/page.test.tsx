import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getFeedMock, getUsersInfoMock } = vi.hoisted(() => ({ getFeedMock: vi.fn(), getUsersInfoMock: vi.fn() }));

vi.mock("@/services/post.service", () => ({ getFeed: getFeedMock }));
vi.mock("@/services/user.service", () => ({ getUsersInfo: getUsersInfoMock }));
vi.mock("@/services/comment.service", () => ({ getComments: vi.fn() }));
vi.mock("@/lib/session", () => ({ getSessionUserId: () => Promise.resolve("u1") }));
// Os comentários são um Server Component assíncrono, que a Testing Library não renderiza.
vi.mock("@/components/posts/post-card", async (importActual) => {
  const { PostCard } = await importActual<typeof import("@/components/posts/post-card")>();
  return { PostCard: (props: Parameters<typeof PostCard>[0]) => <PostCard {...props} comments={null} /> };
});

const { default: FeedPage } = await import("./page");

const post = (id: string, authorId: string) => ({
  id,
  authorId,
  caption: `Legenda ${id}`,
  imageUrl: `https://r2.example/${id}.png`,
  createdAt: "2026-12-23T19:32:21.972Z",
});

describe("FeedPage", () => {
  beforeEach(() => vi.resetAllMocks());

  it("mostra o nome e a foto do autor em cada post", async () => {
    getFeedMock.mockResolvedValue({ posts: [post("p1", "u1"), post("p2", "u2")], hasNextPage: false });
    getUsersInfoMock.mockResolvedValue(
      new Map([["u1", { userId: "u1", username: "ana", displayName: "Ana", bio: null, avatarUrl: "https://r2.example/ana.png" }]]),
    );

    render(await FeedPage({ params: Promise.resolve({}), searchParams: Promise.resolve({}) }));

    const [first, second] = screen.getAllByRole("article");
    expect(getUsersInfoMock).toHaveBeenCalledWith(["u1", "u2"]);
    expect(within(first).getByRole("img", { name: "Foto de Ana" })).toHaveAttribute("src", "https://r2.example/ana.png");
    expect(within(first).getAllByText("Ana")).toHaveLength(2); // cabeçalho e legenda
    expect(within(second).getByRole("img", { name: "Avatar de Membro da CT" })).toBeInTheDocument();
  });
});
