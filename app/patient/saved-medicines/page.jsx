import { Suspense } from "react";
import SavedMedicinesClientWrapper from "./SavedMedicinesClientWrapper";

export default function PatientSavedMedicinesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>}>
      <SavedMedicinesClientWrapper />
    </Suspense>
  );
}