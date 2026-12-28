"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { PiEye, PiEyeSlash } from "react-icons/pi";
import { cn } from "@/lib/cn";

type PasswordInputProps = Omit<ComponentProps<"input">, "type"> & {
  /** Completa o nome do botão ("Mostrar senha"). Troque quando houver mais de um campo de senha na tela. */
  revealName?: string;
};

/** Campo de senha com um botão para mostrar ou ocultar o que foi digitado. Usado pelo `Field`. */
export function PasswordInput({ className, revealName = "senha", ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Ao enviar, volta a ocultar: depois de um erro, a próxima tentativa não começa com a senha à mostra.
  useEffect(() => {
    const form = buttonRef.current?.form;
    const hide = () => setVisible(false);
    form?.addEventListener("submit", hide);
    return () => form?.removeEventListener("submit", hide);
  }, []);

  return (
    <>
      {/* ms-reveal: esconde o botão parecido que o Edge coloca sozinho. */}
      <input {...props} type={visible ? "text" : "password"} className={cn(className, "min-w-0 [&::-ms-reveal]:hidden")} />
      {/* As margens negativas dão 44x44px de área de toque sem aumentar a altura do campo. */}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={`${visible ? "Ocultar" : "Mostrar"} ${revealName}`}
        aria-controls={props.id}
        className="-my-2 -mr-2 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-2xl opacity-70 transition hover:opacity-100 focus-visible:opacity-100"
      >
        {visible ? <PiEyeSlash aria-hidden /> : <PiEye aria-hidden />}
      </button>
    </>
  );
}
