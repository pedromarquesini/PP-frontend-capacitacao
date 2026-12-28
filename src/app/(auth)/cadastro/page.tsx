import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Cadastro" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="sr-only">Cadastro</h1>
      <RegisterForm />
    </>
  );
}
