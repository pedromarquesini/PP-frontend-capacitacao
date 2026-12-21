import type { IconType } from "react-icons";
import { PiHouse, PiPencilSimple, PiPlusSquare, PiUserCircle } from "react-icons/pi";

export type NavItem = { href: string; label: string; icon: IconType };

/** Itens do menu. Para criar uma tela nova, adicione a rota aqui. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/perfil", label: "Perfil", icon: PiUserCircle },
  { href: "/entrada", label: "Feed", icon: PiHouse },
  { href: "/enviar", label: "Postar", icon: PiPlusSquare },
  { href: "/enviados", label: "Editar", icon: PiPencilSimple },
];

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
