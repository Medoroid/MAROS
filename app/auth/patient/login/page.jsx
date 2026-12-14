import { Suspense } from "react";
import LoginForm from "./LoginForm";

export default function PatientLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>}>
      <LoginForm />
    </Suspense>
  );
}