"use client";

import { useActionState } from "react";
import { PiPencilSimple } from "react-icons/pi";
import { updateBioAction, updateNameAction } from "@/actions/profile";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/form-state";
import { BIO_MAX_LENGTH, DISPLAY_NAME_MAX_LENGTH } from "@/schemas/profile";

export function UpdateNameForm({ displayName }: { displayName: string | null }) {
  const [state, formAction] = useActionState(updateNameAction, initialFormState);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <Field
        label="Nome"
        name="displayName"
        autoComplete="name"
        placeholder="Como você quer ser chamado"
        maxLength={DISPLAY_NAME_MAX_LENGTH}
        icon={<PiPencilSimple />}
        defaultValue={state.values?.displayName ?? displayName ?? ""}
        errors={state.fieldErrors?.displayName}
      />
      <FormMessage state={state} />
      <SubmitButton variant="secondary" pendingLabel="Salvando..." className="self-center">
        Alterar nome
      </SubmitButton>
    </form>
  );
}

export function UpdateBioForm({ bio }: { bio: string | null }) {
  const [state, formAction] = useActionState(updateBioAction, initialFormState);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <Field
        multiline
        label="Biografia"
        name="bio"
        placeholder={`Conte um pouco sobre você (até ${BIO_MAX_LENGTH} caracteres)`}
        maxLength={BIO_MAX_LENGTH}
        defaultValue={state.values?.bio ?? bio ?? ""}
        errors={state.fieldErrors?.bio}
        className="[&_textarea]:h-32 [&_textarea]:min-h-0 [&_textarea]:resize-none"
      />
      <FormMessage state={state} />
      <SubmitButton variant="secondary" pendingLabel="Salvando..." className="self-center">
        Alterar biografia
      </SubmitButton>
    </form>
  );
}
