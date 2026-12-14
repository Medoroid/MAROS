import { Suspense } from "react";
import RegisterForm from "./RegisterForm";

export default function PatientRegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>}>
      <RegisterForm />
    </Suspense>
  );
}