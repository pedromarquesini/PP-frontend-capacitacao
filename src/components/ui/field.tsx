import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { PasswordInput } from "./password-input";

type BaseProps = {
  label: string;
  icon?: ReactNode;
  /** Instrução que fica sempre visível abaixo do campo (o placeholder some ao digitar). */
  hint?: string;
  errors?: string[];
  /** "dark" para os formulários sobre fundo preto (login/cadastro). */
  tone?: "light" | "dark";
  /** Só para senhas: completa o nome do botão "Mostrar ...". */
  revealName?: string;
};

type InputFieldProps = BaseProps & ComponentProps<"input"> & { multiline?: false };
type TextareaFieldProps = BaseProps & ComponentProps<"textarea"> & { multiline: true };

/** Campo com label acessível, ícone opcional e mensagens de erro do Zod. Com `type="password"`, ganha o botão de mostrar a senha. */
export function Field(props: InputFieldProps | TextareaFieldProps) {
  const { label, icon, hint, errors, tone = "light", revealName, className, multiline, ...rest } = props;
  const generatedId = useId();
  const id = rest.id ?? generatedId;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const hasError = Boolean(errors?.length);

  const control = cn(
    "w-full bg-transparent outline-none",
    tone === "dark" ? "text-white placeholder:text-white/60" : "text-ct-black placeholder:text-ct-black/60",
  );
  const a11yProps = {
    id,
    "aria-invalid": hasError,
    "aria-describedby": [hint && hintId, hasError && errorId].filter(Boolean).join(" ") || undefined,
  };
  const inputProps = { ...a11yProps, className: cn(control, "text-lg"), ...(rest as ComponentProps<"input">) };

  return (
    <div className={cn("flex w-full flex-col gap-1", className)}>
      <label htmlFor={id} className={cn("text-sm font-semibold", tone === "dark" ? "text-white/80" : "text-ct-black/70")}>
        {label}
      </label>
      <div
        className={cn(
          "flex items-start gap-3 transition",
          // No foco a linha dobra de espessura: só mudar o tom do laranja quase não se nota.
          tone === "dark"
            ? "text-white focus-within:border-ct-orange focus-within:shadow-ct-orange"
            : "text-ct-black focus-within:border-ct-orange-dark focus-within:shadow-ct-orange-dark",
          multiline ? "focus-within:shadow-[0_0_0_2px]" : "focus-within:shadow-[0_2px_0_0]",
          multiline ? "rounded-2xl border-2 bg-white p-4" : "border-b-2 pb-2",
          hasError ? "border-danger" : tone === "dark" ? "border-ct-orange/70" : "border-ct-orange-dark",
        )}
      >
        {icon && (
          <span aria-hidden className={cn("mt-0.5 text-2xl", tone === "dark" ? "text-white" : "text-ct-black/60")}>
            {icon}
          </span>
        )}
        {multiline ? (
          <textarea
            {...a11yProps}
            className={cn(control, "min-h-48 resize-y")}
            {...(rest as ComponentProps<"textarea">)}
          />
        ) : inputProps.type === "password" ? (
          <PasswordInput {...inputProps} revealName={revealName} />
        ) : (
          <input {...inputProps} />
        )}
      </div>
      {hint && (
        <p id={hintId} className={cn("text-sm", tone === "dark" ? "text-white/70" : "text-ct-black/60")}>
          {hint}
        </p>
      )}
      {hasError && (
        <p id={errorId} className={cn("text-sm", tone === "dark" ? "text-orange-300" : "text-danger")}>
          {errors![0]}
        </p>
      )}
    </div>
  );
}
